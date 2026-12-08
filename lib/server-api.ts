import { cookies } from "next/headers";
import "server-only";
import { AUTH_REFRESH_ENABLED } from "./session-refresh";
import { isAuthFailure } from "./session-expiry";
import { redirectMissingSession } from "./server-session-redirect";

const API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8000";

export async function serverApiClient<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = (await cookies()).get("token")?.value;

  if (!token) {
    if (AUTH_REFRESH_ENABLED) return redirectMissingSession();
    throw new Error("Unauthorized");
  }

  const headers = new Headers(options.headers);
  headers.set("Cookie", `token=${token}`);

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    if (AUTH_REFRESH_ENABLED && isAuthFailure(response.status, error)) return redirectMissingSession();
    throw new Error(error?.message || `API Error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
