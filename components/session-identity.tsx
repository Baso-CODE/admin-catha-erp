"use client";
import { useEffect } from "react";
import { AUTH_EPOCH_KEY, AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";

export function SessionIdentity({ userId }: { userId: string }) {
  useEffect(() => {
    if (!AUTH_REFRESH_ENABLED) return;
    const changed = (event: StorageEvent) => {
      if (event.key === AUTH_EPOCH_KEY) window.location.replace("/post-login");
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  // Non-secret user identity from the authenticated server layout. No token.
  return <span hidden aria-hidden="true" data-catha-session-user={userId} />;
}
