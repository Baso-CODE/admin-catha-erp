import { requestError } from "./session-expiry";

import { sessionFetch } from "./session-refresh";

export async function apiDownload(endpoint: string, filename: string): Promise<void> {
  const response = await sessionFetch(endpoint, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) {
    const error: unknown = await response.json().catch(() => null);
    throw requestError(response.status, error, endpoint, `Download gagal (${response.status}).`);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
