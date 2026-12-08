import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_REFRESH_ENABLED, restorePath } from "@/lib/session-refresh";

export async function redirectMissingSession(): Promise<never> {
  if (!AUTH_REFRESH_ENABLED) redirect("/login");
  const requestHeaders = await headers();
  redirect(restorePath(requestHeaders.get("x-catha-return-path")));
}
