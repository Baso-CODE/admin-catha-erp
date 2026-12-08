"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AUTH_REFRESH_ENABLED, restoreSession, safeReturnPath } from "@/lib/session-refresh";

const HOP_KEY = "catha.auth.restore-hop.v1";
export function SessionRestore({ next, entry = false }: { next?: string; entry?: boolean }) {
  const target = safeReturnPath(next) || "/post-login";
  const [state, setState] = useState<"loading" | "unavailable">("loading");
  const running = useRef(false);
  const attempt = async (manual = false) => {
    if (running.current) return;
    running.current = true;
    setState("loading");
    try {
      if (!AUTH_REFRESH_ENABLED) { window.location.replace("/login"); return; }
      // Never loop if the new cookies are not visible to Next.js server rendering.
      const prior = Number(sessionStorage.getItem(HOP_KEY) || "0");
      if (!manual && prior && Date.now() - prior < 30000) { setState("unavailable"); return; }
      const result = await restoreSession();
      if (result.kind === "ready") {
        sessionStorage.setItem(HOP_KEY, String(Date.now()));
        window.location.replace(target);
      } else if (result.kind === "expired") {
        window.location.replace(entry ? "/login" : "/login?reason=session-expired");
      } else setState("unavailable");
    } catch { setState("unavailable"); }
    finally { running.current = false; }
  };
  // Strict Mode's repeated effect shares one attempt; no cleanup abort of refresh.
  useEffect(() => { void attempt(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <main className="flex min-h-screen items-center justify-center bg-background p-4">
    <div className="w-full max-w-sm rounded-xl border bg-card p-6 text-center shadow-sm">
      <h1 className="text-lg font-semibold">{state === "loading" ? "Memulihkan sesi" : "Sesi belum dapat dipulihkan"}</h1>
      <p role="status" className="mt-2 text-sm text-muted-foreground">{state === "loading" ? "Memeriksa sesi login Anda…" : "Periksa koneksi, lalu coba lagi atau masuk kembali."}</p>
      {state === "unavailable" && <div className="mt-4 flex flex-col gap-2">
        <Button onClick={() => void attempt(true)}>Coba lagi</Button>
        <Button variant="outline" onClick={() => window.location.replace("/login?reason=session-expired")}>Login kembali</Button>
      </div>}
    </div>
  </main>;
}
