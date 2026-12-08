"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { ShieldCheck, Monitor, RefreshCw, Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";
import { sessionManagementService, type ManagedSession, type SessionList } from "@/app/services/session-management.service";
import { toast } from "sonner";

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date) + " WIB" : "—";
}
function SessionRow({ session, current, disabled, onRevoke }: { session: ManagedSession; current?: boolean; disabled: boolean; onRevoke: () => void }) {
  return <div className="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between">
    <div className="flex min-w-0 gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted"><Monitor className="size-5" aria-hidden="true" /></div>
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2"><p className="break-words font-medium">{session.deviceLabel || "Perangkat tidak dikenal"}</p>{current && <span className="rounded-full border px-2 py-0.5 text-xs font-medium text-primary">Sesi ini</span>}</div>
        <dl className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-[auto_1fr] sm:gap-x-4">
          <dt>Login</dt><dd>{formatDate(session.createdAt)}</dd>
          <dt>Last renewal</dt><dd>{formatDate(session.lastUsedAt)}</dd>
          <dt>Berakhir</dt><dd>{formatDate(session.expiresAt)}</dd>
        </dl>
      </div>
    </div>
    {!current && <Button variant="outline" size="sm" disabled={disabled} onClick={onRevoke} className="w-full shrink-0 text-destructive sm:w-auto">Cabut sesi</Button>}
  </div>;
}
type Confirmation = { kind: "one"; session: ManagedSession } | { kind: "all" };
export function SecuritySessions() {
  const [data, setData] = useState<SessionList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [working, setWorking] = useState(false);
  const active = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const mounted = useRef(false);
  const load = useCallback(async (page = 1) => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setLoading(true); setError(null);
    try {
      const next = await sessionManagementService.list(page, controller.signal);
      if (!controller.signal.aborted) setData(next);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Gagal memuat sesi.");
    } finally { if (!controller.signal.aborted) setLoading(false); }
  }, []);
  useEffect(() => {
    mounted.current = true;
    if (AUTH_REFRESH_ENABLED) void load();
    return () => { mounted.current = false; active.current?.abort(); };
  }, [load]);
  async function revoke() {
    if (!confirmation || busy.current || loading || error) return;
    busy.current = true; setWorking(true);
    try {
      const result = confirmation.kind === "one" ? await sessionManagementService.revoke(confirmation.session.id) : await sessionManagementService.revokeOthers();
      if (!mounted.current) return;
      toast.success(`${result.revoked} sesi dicabut.`);
      setConfirmation(null);
      await load(data?.page ?? 1);
    } catch (err) {
      if (!mounted.current) return;
      toast.error(err instanceof Error ? err.message : "Gagal mencabut sesi.");
      setConfirmation(null);
      await load(data?.page ?? 1);
    } finally { busy.current = false; if (mounted.current) setWorking(false); }
  }
  if (!AUTH_REFRESH_ENABLED) return <div className="mx-auto max-w-3xl space-y-3"><h1 className="text-2xl font-semibold">Security & Sessions</h1><p className="text-muted-foreground">Pengelolaan sesi belum diaktifkan.</p></div>;
  const disabled = working || loading || !!error;
  return <div className="mx-auto w-full max-w-4xl space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-3"><div className="space-y-1"><h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight"><ShieldCheck className="size-6 shrink-0" />Security & Sessions</h1><p className="text-sm text-muted-foreground">Kelola sesi login akun Anda dan cabut akses yang tidak lagi diperlukan.</p></div><Button variant="outline" disabled={working || loading} onClick={() => void load(data?.page ?? 1)}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />Muat ulang</Button></header>
    {loading && !data && <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Memuat sesi...</div>}
    {error && <div role="alert" className="rounded-lg border border-destructive/40 p-4 text-sm text-destructive">{error}</div>}
    {data && <>
      <Card><CardHeader><CardTitle>Sesi saat ini</CardTitle></CardHeader><CardContent><SessionRow session={data.current} current disabled onRevoke={() => {}} /></CardContent></Card>
      <Card><CardHeader className="space-y-3"><CardTitle>Sesi lain ({data.totalOthers})</CardTitle><Button variant="outline" className="w-fit text-destructive" disabled={disabled || data.totalOthers === 0} onClick={() => setConfirmation({kind:"all"})}><LogOut className="size-4" />Keluar dari semua perangkat lain</Button></CardHeader><CardContent className="space-y-3">
        {data.others.length === 0 ? <p className="text-sm text-muted-foreground">Tidak ada sesi aktif lain.</p> : data.others.map(session => <SessionRow key={session.id} session={session} disabled={disabled} onRevoke={() => setConfirmation({kind:"one",session})} />)}
        {data.totalPages > 1 && <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>Halaman {data.page} dari {data.totalPages}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={disabled || data.page <= 1} onClick={() => void load(data.page - 1)}>Sebelumnya</Button><Button variant="outline" size="sm" disabled={disabled || data.page >= data.totalPages} onClick={() => void load(data.page + 1)}>Berikutnya</Button></div></div>}
      </CardContent></Card>
    </>}
    <p className="text-xs text-muted-foreground">Label browser dan sistem operasi merupakan perkiraan saat login. Last renewal menunjukkan waktu penerbitan atau pembaruan token terakhir, bukan seluruh aktivitas perangkat. Waktu menggunakan WIB.</p>
    <Dialog open={confirmation !== null} onOpenChange={open => { if (!open && !busy.current) setConfirmation(null); }}><DialogContent><DialogHeader><DialogTitle>{confirmation?.kind === "all" ? "Keluar dari semua sesi lain?" : "Cabut sesi ini?"}</DialogTitle><DialogDescription>{confirmation?.kind === "all" ? "Semua sesi aktif lain milik akun Anda akan dicabut. Sesi yang sedang digunakan tetap aktif." : `${confirmation?.kind === "one" ? confirmation.session.deviceLabel || "Perangkat tidak dikenal" : "Sesi ini"} akan kehilangan akses dan harus login kembali.`}</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" disabled={working} onClick={() => setConfirmation(null)}>Batal</Button><Button variant="destructive" disabled={disabled || !confirmation} onClick={() => void revoke()}>{working && <Loader2 className="size-4 animate-spin" />}Cabut sesi</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
