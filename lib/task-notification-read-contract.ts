// Keep selection and validation aligned with the TRA1 backend.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LIMIT = 500;
const TASK_TYPES = new Set(["TASK_ASSIGNED", "TASK_STATUS_CHANGED", "TASK_COMMENTED", "TASK_DUE_SOON"]);
const validId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
const validCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;

export interface TaskReadCandidate {
  taskId: string;
  requestVersion: number;
  session: string;
  notificationIds: readonly string[];
}

export interface TaskNotificationReadResult {
  taskId: string;
  markedCount: number;
  taskUnreadCount: number;
  unreadCount: number;
}

export function isTaskNotification(notification: { entity: unknown; type: unknown }): boolean {
  return notification.entity === "Task" && typeof notification.type === "string" && TASK_TYPES.has(notification.type);
}

export function taskNotificationHref(notification: { entity: unknown; type: unknown; entityId: unknown }): string | null {
  return isTaskNotification(notification) && validId(notification.entityId)
    ? `/internal/tasks?uepTask=${encodeURIComponent(notification.entityId)}`
    : null;
}

export function taskReadCandidate(
  detail: { id: unknown; unreadNotificationCount?: unknown; notificationReadSnapshot?: unknown },
  requestVersion: number,
  session: string | null,
): TaskReadCandidate | null {
  const snap = asRecord(detail.notificationReadSnapshot);
  const count = detail.unreadNotificationCount;
  if (!session || !validId(detail.id) || !validCount(count) || !snap || typeof snap.hasMore !== "boolean") return null;
  const ids = snap.notificationIds;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > LIMIT || !ids.every(validId) ||
    new Set(ids).size !== ids.length) return null;
  if (snap.hasMore ? ids.length !== LIMIT || count <= LIMIT : count !== ids.length) return null;
  return { taskId: detail.id, requestVersion, session, notificationIds: [...ids] };
}

export function isCurrentTaskRead(candidate: TaskReadCandidate, state: {
  open: boolean; ready: boolean; activeTaskId: string; requestVersion: number; session: string | null;
}): boolean {
  return state.open && state.ready && candidate.taskId === state.activeTaskId &&
    candidate.requestVersion === state.requestVersion && candidate.session === state.session;
}

export function parseTaskReadResult(value: unknown, taskId: string, requestedCount: number): TaskNotificationReadResult {
  const response = asRecord(value);
  const data = asRecord(response?.data);
  if (response?.success !== true || !data || data.taskId !== taskId ||
    !validCount(data.markedCount) || data.markedCount > requestedCount ||
    !validCount(data.taskUnreadCount) || !validCount(data.unreadCount)) {
    throw new Error("Respons status baca task tidak valid.");
  }
  return { taskId, markedCount: data.markedCount, taskUnreadCount: data.taskUnreadCount, unreadCount: data.unreadCount };
}

/** One attempt per committed snapshot/retry; never auto-replay a failed mutation. */
export class TaskReadAttemptGate {
  private pending: string | null = null;
  private attempted: string | null = null;
  canBegin(key: string): boolean { return this.pending === null && this.attempted !== key; }
  begin(key: string): boolean {
    if (!this.canBegin(key)) return false;
    this.pending = key;
    this.attempted = key;
    return true;
  }
  finish(key: string) { if (this.pending === key) this.pending = null; }
}

// The browser adapter supplies RAF and live visibility/identity predicates.
// Kept framework-independent so cancellation/race behavior can be tested.
export function createVisibleReadScheduler(env: {
  canStart: () => boolean;
  requestFrame: (callback: () => void) => number;
  cancelFrame: (id: number) => void;
  start: () => void;
}) {
  let first: number | null = null;
  let second: number | null = null;
  let disposed = false;
  function cancel() {
    if (first !== null) env.cancelFrame(first);
    if (second !== null) env.cancelFrame(second);
    first = second = null;
  }
  function schedule() {
    if (disposed || first !== null || second !== null || !env.canStart()) return;
    first = env.requestFrame(() => {
      first = null;
      if (disposed || !env.canStart()) return;
      second = env.requestFrame(() => {
        second = null;
        if (!disposed && env.canStart()) env.start();
      });
    });
  }
  return { schedule, cancel, dispose: () => { disposed = true; cancel(); } };
}

export function createTaskReadReconciler(env: {
  currentSession: () => string | null;
  anyTaskModalOpen: () => boolean;
  notifyCommitted: (session: string) => void;
  notifyReconcile: (session: string) => void;
  setTimer: (callback: () => void, delay: number) => number;
  clearTimer: (id: number) => void;
  onBlocked?: () => void;
  onSettled?: () => void;
}) {
  let deferredSession: string | null = null;
  let timer: number | null = null;
  function schedule() {
    if (deferredSession === null) return;
    if (timer !== null) env.clearTimer(timer);
    timer = env.setTimer(() => {
      timer = null;
      const session = deferredSession;
      if (session === null || session !== env.currentSession()) { deferredSession = null; env.onSettled?.(); return; }
      if (env.anyTaskModalOpen()) { env.onBlocked?.(); return; }
      deferredSession = null;
      env.onSettled?.();
      env.notifyReconcile(session);
    }, 160);
  }
  function invalidate(session: string) {
    if (session !== env.currentSession()) return;
    deferredSession = session;
    schedule();
  }
  function publish(session: string) {
    if (session !== env.currentSession()) return;
    env.notifyCommitted(session);
    invalidate(session);
  }
  return { schedule, publish, invalidate };
}

// The server applies unreadOnly before pagination. Do not accept an older
// backend that silently ignored it, or a malformed/contradictory page.
export function assertUnreadTaskPage(enabled: boolean, applied: unknown, rows: unknown): void {
  if (!enabled) return;
  if (applied !== true || !Array.isArray(rows) || rows.some(row => {
    const item = asRecord(row);
    return !item || !validCount(item.unreadNotificationCount) || item.unreadNotificationCount === 0;
  })) throw new Error("Filter Unread belum didukung API atau hasil tidak konsisten. Muat ulang.");
}

export function unreadPageRecovery(enabled: boolean, page: number, totalPages: number): number | null {
  if (!enabled || !Number.isSafeInteger(page) || page < 1 || !validCount(totalPages)) return null;
  const last = Math.max(1, totalPages);
  return page > last ? last : null;
}

/** Compare the opaque per-task distribution, not just global unread count.
 * Old/over-limit backend falls back to the validated total unread count.
 * First authenticated sample triggers one safe revalidation to close the initial-load race.
 */
export class TaskUnreadRevisionTracker {
  private session: string | null = null;
  private last: string | null = null;
  observe(session: string, revision: unknown, unreadCount: unknown): boolean {
    if (!session || !validCount(unreadCount)) return false;
    const key = typeof revision === "string" && /^[0-9a-f]{64}$/.test(revision)
      ? "tasks:" + revision : "total:" + unreadCount;
    if (this.session !== session) { this.session = session; this.last = key; return true; }
    if (this.last === key) return false;
    this.last = key;
    return true;
  }
}

export const TASK_READ_SYNC_KEY = "catha:task-read-sync:v1";

export function parseTaskReadSync(raw: unknown, currentSession: string | null): string | null {
  if (typeof raw !== "string" || raw.length > 2048 || !currentSession) return null;
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  const event = asRecord(value);
  if (!event || Object.keys(event).length !== 2 || event.session !== currentSession ||
    typeof event.nonce !== "string" || !event.nonce || event.nonce.length > 128) return null;
  return currentSession;
}
