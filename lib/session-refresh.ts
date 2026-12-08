import { isAuthFailure, isProtectedPath, requestError, SessionExpiredError } from "./session-expiry";

export const AUTH_REFRESH_ENABLED = process.env.NEXT_PUBLIC_AUTH_REFRESH_ENABLED === "true";
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const AUTH_EPOCH_KEY = "catha.auth.epoch.v1";
const UNCERTAIN_KEY = "catha.auth.refresh-pending.v1";
const LOCK_NAME = "catha.auth.session.v1";
const WAIT_MS = 20000;

type Outcome = { kind: "ready"; userId: string; epoch: string } | { kind: "expired" | "unavailable" | "changed" };
let inFlight: Promise<Outcome> | undefined;
let changedRedirecting = false;

function field(value: unknown, key: string): unknown {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>)[key] : undefined;
}
async function json(response: Response): Promise<unknown> {
  return response.clone().json().catch(() => null);
}
function browser(): boolean { return typeof window !== "undefined"; }
export function canCoordinate(): boolean {
  if (!browser() || typeof navigator === "undefined" || !navigator.locks?.request) return false;
  try {
    const key = "catha.auth.storage-probe";
    window.localStorage.setItem(key, "1");
    window.localStorage.removeItem(key);
    return true;
  } catch { return false; }
}
function epoch(): string { return window.localStorage.getItem(AUTH_EPOCH_KEY) || ""; }
function clearPending(): void { window.localStorage.removeItem(UNCERTAIN_KEY); }
function announceTransition(confirmed: boolean): void {
  if (confirmed) clearPending();
  else window.localStorage.setItem(UNCERTAIN_KEY, "1");
  window.localStorage.setItem(AUTH_EPOCH_KEY, crypto.randomUUID());
}
function currentUser(): string | null {
  return document.querySelector<HTMLElement>("[data-catha-session-user]")?.dataset.cathaSessionUser || null;
}
function navigateChanged(): never {
  if (!changedRedirecting) {
    changedRedirecting = true;
    window.location.replace("/post-login");
  }
  throw new SessionExpiredError();
}
function authPath(path: string): boolean {
  return path === "/auth/login" || path === "/auth/logout" || path === "/auth/refresh" || path === "/auth/change-password";
}
function refreshable(status: number, body: unknown): boolean {
  return status === 401 && ["AUTH_TOKEN_MISSING", "AUTH_TOKEN_EXPIRED", "AUTH_TOKEN_INVALID"].includes(String(field(body, "code")));
}
async function locked<T>(work: () => Promise<T>, mode: LockMode = "exclusive"): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WAIT_MS);
  try {
    return await navigator.locks.request(LOCK_NAME, { mode, signal: controller.signal }, async () => {
      clearTimeout(timer);
      return work();
    });
  } finally { clearTimeout(timer); }
}
async function authFetch(path: string, method: "GET" | "POST"): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WAIT_MS);
  try {
    // Never use a caller's signal for a shared rotation. Never retry this POST.
    const response = await fetch(`${API_URL}${path}`, { method, credentials: "include", cache: "no-store", redirect: "error", signal: controller.signal });
    // Consume the small response body within the timeout. No secrets are returned.
    const body = await response.text();
    return new Response(body || null, { status: response.status, headers: response.headers });
  } finally { clearTimeout(timer); }
}
async function probe(): Promise<Outcome | {kind: "refreshable"}> {
  const response = await authFetch("/auth/me", "GET");
  const data = await json(response);
  if (response.ok) {
    const userId = field(field(data, "data"), "id");
    if (field(data, "success") !== true || typeof userId !== "string" || !userId) return { kind: "unavailable" };
    return { kind: "ready", userId, epoch: epoch() };
  }
  if (refreshable(response.status, data)) return { kind: "refreshable" };
  if (isAuthFailure(response.status, data)) return { kind: "expired" };
  return { kind: "unavailable" };
}
async function renewUnderLock(): Promise<Outcome> {
  const before = await probe();
  if (before.kind === "ready") { clearPending(); return before; }
  if (before.kind !== "refreshable") return before;
  // Another tab may have committed a rotation but lost its response. Fail closed
  // instead of replaying a potentially consumed refresh credential.
  if (window.localStorage.getItem(UNCERTAIN_KEY)) return { kind: "unavailable" };
  window.localStorage.setItem(UNCERTAIN_KEY, "1");
  const response = await authFetch("/auth/refresh", "POST");
  const data = await json(response);
  if (response.ok && field(data, "success") === true) {
    const after = await probe();
    if (after.kind === "ready") { clearPending(); return after; }
    // Cookies might have been blocked. Do not rotate again automatically.
    return { kind: "unavailable" };
  }
  if ((response.status === 401 && isAuthFailure(response.status, data)) ||
      (response.status === 404 && field(data, "code") === "AUTH_REFRESH_DISABLED")) {
    clearPending();
    return { kind: "expired" };
  }
  return { kind: "unavailable" };
}
export function restoreSession(): Promise<Outcome> {
  if (!AUTH_REFRESH_ENABLED || !canCoordinate()) return Promise.resolve({ kind: "expired" });
  if (!inFlight) {
    inFlight = locked(renewUnderLock).catch((): Outcome => ({ kind: "unavailable" })).finally(() => { inFlight = undefined; });
  }
  return inFlight;
}
export class SessionRecoveryError extends Error {
  constructor() { super("Sesi belum dapat dipulihkan. Coba lagi atau login kembali."); this.name = "SessionRecoveryError"; }
}
export class SessionWriteRetryError extends Error {
  constructor() { super("Sesi telah diperbarui. Permintaan perubahan tidak dikirim ulang otomatis. Silakan ulangi tindakan Anda."); this.name = "SessionWriteRetryError"; }
}
function abortIfNeeded(signal?: AbortSignal | null): void {
  if (signal?.aborted) throw signal.reason ?? new DOMException("Aborted", "AbortError");
}
export function safeReturnPath(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 2048 || /[\\\u0000-\u001f\u007f]/.test(raw) || !raw.startsWith("/") || raw.startsWith("//")) return null;
  try {
    const url = new URL(raw, "https://catha.invalid");
    if (url.origin !== "https://catha.invalid" || !isProtectedPath(url.pathname) || /%2f|%5c|%00/i.test(url.pathname)) return null;
    return url.pathname + url.search + url.hash;
  } catch { return null; }
}
export function restorePath(next?: string | null): string {
  const target = safeReturnPath(next);
  return target ? `/session-restore?next=${encodeURIComponent(target)}` : "/session-restore";
}

// Used by apiClient and apiDownload. No retries on server-side calls, on 403
// permission failures, network errors, or unsafe methods.
export function sessionFetch(endpoint: string, config: RequestInit): Promise<Response> {
  return coordinatedFetch(endpoint, config, () => fetch(`${API_URL}${endpoint}`, { ...config, redirect: "error" }));
}

// Same-origin quotation PDF only. The route independently checks auth, scope and versions.
export function sessionQuotationPdfFetch(endpoint: string): Promise<Response> {
  if (!/^\/internal\/quotation-preview\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/pdf(?:\?|$)/i.test(endpoint) || /[\\\u0000-\u001f]/.test(endpoint)) throw new Error("Invalid PDF endpoint");
  const config: RequestInit = { method: "GET", credentials: "same-origin", cache: "no-store", redirect: "error" };
  return coordinatedFetch(endpoint, config, () => fetch(endpoint, config));
}

async function coordinatedFetch(endpoint: string, config: RequestInit, run: () => Promise<Response>): Promise<Response> {
  if (!AUTH_REFRESH_ENABLED || !browser()) return run();
  const path = endpoint.split("?")[0];
  if (authPath(path)) {
    if (path === "/auth/refresh") throw new Error("Gunakan restoreSession untuk refresh session.");
    if (!canCoordinate()) return run();
    return locked(async () => {
      abortIfNeeded(config.signal);
      let response: Response;
      try { response = await run(); }
      catch (error) { announceTransition(false); throw error; }
      if (response.ok) announceTransition(true);
      else if (response.status >= 500) announceTransition(false);
      return response;
    });
  }
  const protectedPage = isProtectedPath(window.location.pathname);
  if (!protectedPage || !canCoordinate()) return run();
  const expected = currentUser();
  const initialEpoch = epoch();
  const response = await locked(async () => {
    abortIfNeeded(config.signal);
    if (epoch() !== initialEpoch) return navigateChanged();
    return run();
  }, "shared");
  abortIfNeeded(config.signal);
  if (epoch() !== initialEpoch) return navigateChanged();
  if (response.ok || response.status !== 401) return response;
  const data = await json(response);
  if (!refreshable(response.status, data)) return response;
  const outcome = await restoreSession();
  abortIfNeeded(config.signal);
  if (epoch() !== initialEpoch) return navigateChanged();
  if (outcome.kind === "expired") throw requestError(401, { code: "AUTH_TOKEN_EXPIRED" }, endpoint, "Sesi telah berakhir.");
  if (outcome.kind !== "ready") throw new SessionRecoveryError();
  if (!expected || expected !== outcome.userId || outcome.epoch !== initialEpoch) return navigateChanged();
  const method = (config.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") throw new SessionWriteRetryError();
  // Shared lock prevents an auth transition between the epoch check and retry.
  return locked(async () => {
    abortIfNeeded(config.signal);
    if (epoch() !== initialEpoch || currentUser() !== expected) return navigateChanged();
    const retry = await run();
    abortIfNeeded(config.signal);
    return retry;
  }, "shared");
}
