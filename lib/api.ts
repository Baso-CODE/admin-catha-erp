import { requestError } from "./session-expiry";

import { sessionFetch } from "./session-refresh";

interface FetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function apiClient<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }
  const config: RequestInit = { ...options, headers, credentials: "include", body };
  const response = await sessionFetch(endpoint, config);
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);
    throw requestError(response.status, data, endpoint, `Terjadi kesalahan pada server (${response.status}).`);
  }
  return response.json() as Promise<T>;
}
