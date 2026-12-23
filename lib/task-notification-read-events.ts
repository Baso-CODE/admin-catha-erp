import { AUTH_EPOCH_KEY } from "@/lib/session-refresh";
import { createTaskReadReconciler, parseTaskReadSync, TASK_READ_SYNC_KEY, TaskUnreadRevisionTracker } from "./task-notification-read-contract";

// No notification IDs, task IDs, tokens, messages or counts in sync signals.
// Each tab re-fetches authoritative data under its own authenticated session.
export const TASK_READ_COMMITTED = "catha:task-read-committed";
export const TASK_READ_RECONCILE = "catha:task-read-reconcile";
const WORKSPACE_BLOCKERS = '[data-catha-task-detail][data-state="open"],[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="listbox"][data-state="open"],[role="menu"][data-state="open"],[data-catha-task-read-block]';

export function taskReadSession(): string | null {
  if (typeof document === "undefined") return null;
  const user = document.querySelector<HTMLElement>("[data-catha-session-user]")?.dataset.cathaSessionUser;
  if (!user) return null;
  let epoch: string | null = null;
  try { epoch = window.localStorage.getItem(AUTH_EPOCH_KEY); } catch { /* identity scoped by server */ }
  return JSON.stringify([user, epoch]);
}

export function isCurrentTaskReadEvent(event: Event): boolean {
  const session = taskReadSession();
  return session !== null && (event as CustomEvent<unknown>).detail === session;
}

// No reload during modal/inline rename/drag/pending bulk work or hidden tabs.
const blocked = () => document.visibilityState !== "visible" || document.querySelector(WORKSPACE_BLOCKERS) !== null;
let blockerObserver: MutationObserver | null = null;
function stopWatching() { blockerObserver?.disconnect(); blockerObserver = null; }
function watchBlockers() {
  if (document.visibilityState !== "visible" || blockerObserver || typeof MutationObserver === "undefined") return;
  // Activated only for a deferred reconciliation, not a continuous DOM poll.
  blockerObserver = new MutationObserver(() => {
    if (!blocked()) { stopWatching(); reconciler.schedule(); }
  });
  blockerObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state", "role", "data-catha-task-read-block"] });
}

// Lazy browser access (safe on SSR). Bell refresh never rewrites task counts
// from a stale response and the workspace waits until interactions are safe.
const reconciler = createTaskReadReconciler({
  currentSession: taskReadSession,
  anyTaskModalOpen: blocked,
  notifyCommitted: session => window.dispatchEvent(new CustomEvent(TASK_READ_COMMITTED, { detail: session })),
  notifyReconcile: session => window.dispatchEvent(new CustomEvent(TASK_READ_RECONCILE, { detail: session })),
  setTimer: (callback, delay) => window.setTimeout(callback, delay),
  clearTimer: id => window.clearTimeout(id),
  onBlocked: watchBlockers,
  onSettled: stopWatching,
});
const tracker = new TaskUnreadRevisionTracker();

export function scheduleTaskReadReconciliation(): void {
  if (typeof window !== "undefined") reconciler.schedule();
}

// Successful automatic or explicit manual read only. Transient storage event
// works across same-origin tabs; if storage is denied the existing visible
// notification poll/visibility revalidation still converges.
export function publishTaskReadCommitted(session: string): void {
  if (typeof window === "undefined" || session !== taskReadSession()) return;
  reconciler.publish(session);
  try {
    const nonce = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}:${Math.random()}`;
    window.localStorage.setItem(TASK_READ_SYNC_KEY, JSON.stringify({ session, nonce }));
    window.localStorage.removeItem(TASK_READ_SYNC_KEY);
  } catch { /* Same-tab and server revalidation remain active. */ }
}

export function receiveTaskReadSync(event: StorageEvent): void {
  if (event.key !== TASK_READ_SYNC_KEY) return;
  const session = parseTaskReadSync(event.newValue, taskReadSession());
  if (session) reconciler.publish(session); // local only; never rebroadcast
}

// Reuse existing Bell fetches and 60-second visible polling. A changed task
// distribution invalidates only workspace snapshots, without fetching Bell
// recursively or sending cross-tab feedback loops.
export function observeTaskUnreadRevision(session: string, revision: unknown, unreadCount: unknown): void {
  if (session === taskReadSession() && tracker.observe(session, revision, unreadCount)) reconciler.invalidate(session);
}
