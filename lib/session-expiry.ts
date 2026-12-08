// Shared by browser API clients and server callers. Never inspect or expose cookies.
const authCodes = new Set([
  "AUTH_TOKEN_MISSING", "AUTH_TOKEN_EXPIRED", "AUTH_TOKEN_INVALID", "AUTH_USER_INACTIVE",
]);
const legacy401 = new Set([
  "Akses ditolak. Token tidak ditemukan di cookie.",
  "Autentikasi gagal. User tidak ditemukan atau tidak aktif.",
  "Autentikasi gagal. Sesi tidak valid.",
]);
const legacy403 = "Token tidak valid atau sudah kedaluwarsa.";

function field(payload: unknown, key: string): string | undefined {
  if (typeof payload !== "object" || payload === null) return undefined;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

export function isAuthFailure(status: number, payload: unknown): boolean {
  const code = field(payload, "code");
  const message = field(payload, "message");
  return (status === 401 && ((code !== undefined && authCodes.has(code)) || (message !== undefined && legacy401.has(message)))) ||
    (status === 403 && message === legacy403);
}

export function isProtectedPath(path: string): boolean {
  return path === "/internal" || path.startsWith("/internal/") || path === "/portal" || path.startsWith("/portal/");
}

export class SessionExpiredError extends Error {
  constructor() {
    super("Sesi Anda telah berakhir. Silakan login kembali.");
    this.name = "SessionExpiredError";
  }
}

let redirecting = false;

export function requestError(status: number, payload: unknown, endpoint: string, fallback: string): Error {
  const path = endpoint.split("?")[0];
  if (path !== "/auth/login" && path !== "/auth/logout" &&
      isAuthFailure(status, payload) && typeof window !== "undefined" &&
      isProtectedPath(window.location.pathname)) {
    if (!redirecting) {
      redirecting = true;
      window.location.replace("/login?reason=session-expired");
    }
    return new SessionExpiredError();
  }
  return new Error(field(payload, "message") || fallback);
}
