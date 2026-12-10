"use client";

import { useEffect, useState, useId, useRef } from "react";
import { History, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TaskDetail } from "@/app/services/task.service";
import { taskBriefHistoryService, type BriefVersionMetadata, type BriefVersionDetail } from "@/app/services/task-brief-history.service";
import { RichBriefView } from "./task-rich-brief";
import { TaskBriefHistoryCompare } from "./task-brief-history-compare";
import { toast } from "sonner";

const sourceLabels: Record<BriefVersionMetadata["source"], string> = { BASELINE: "Baseline", EDIT: "Edit", TEMPLATE: "Template", RECURRING: "Recurring", RESTORE: "Restore" };
function recordedAt(raw: string) {
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? "Waktu tidak tersedia" : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date) + " WIB";
}
function sourceLabel(row: BriefVersionMetadata) { return sourceLabels[row.source] ?? "Sumber tidak dikenal"; }
function actorLabel(row: BriefVersionMetadata) { return row.actorName ?? (row.source === "BASELINE" ? "Actor tidak diketahui" : "Actor tidak tersedia"); }

type RestoreProps = { canRestore: boolean; restoring: boolean; onRestoring: (value:boolean)=>void; onRefresh: ()=>void };
function HistoryPanel({ task, panelId, canRestore, restoring, onRestoring, onRefresh }: { task: TaskDetail; panelId: string } & RestoreProps) {
  const [rows, setRows] = useState<BriefVersionMetadata[]>([]);
  const [before, setBefore] = useState<number | undefined>();
  const [nextBefore, setNextBefore] = useState<number | null>(null);
  const [revision, setRevision] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [detail, setDetail] = useState<BriefVersionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailRevision, setDetailRevision] = useState(0);
  const taskId = task.id;
  const [comparing,setComparing] = useState(false);
  const [confirm,setConfirm] = useState(false);
  const [restoreError,setRestoreError] = useState("");
  const [restoreNeedsRefresh,setRestoreNeedsRefresh] = useState(false);
  const pending=useRef(false);
  const mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  useEffect(()=>{if(!canRestore&&!restoring)setConfirm(false);},[canRestore,restoring]);
  async function restoreSelected() {
    if(!canRestore || restoring || pending.current || !confirm || selected===null || detail?.version!==selected || detailLoading || detailError || restoreNeedsRefresh || comparing) return;
    pending.current=true;onRestoring(true);setRestoreError("");
    try {
      const result=await taskBriefHistoryService.restore(taskId,selected,task.updatedAt);
      if(mounted.current){toast.success(result.changed?`Brief dipulihkan sebagai Version ${result.version}.`:"Brief aktif sudah sama dengan snapshot tersebut.");setConfirm(false);setRestoreNeedsRefresh(true);onRefresh();}
    }catch(error){if(mounted.current){setRestoreError(error instanceof Error?error.message:"Restore belum dapat dikonfirmasi. Muat ulang detail task.");setConfirm(false);setRestoreNeedsRefresh(true);}}
    finally{pending.current=false;onRestoring(false);}
  }

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setListLoading(true); setListError("");
    taskBriefHistoryService.list(taskId, before, controller.signal).then(page => {
      if (!active) return;
      setRows(previous => before === undefined ? page.rows : [...previous, ...page.rows.filter(row => !previous.some(item => item.id === row.id))]);
      setNextBefore(page.nextBefore);
      if (before === undefined) setSelected(page.rows[0]?.version ?? null);
    }).catch(() => {
      if (!active) return;
      setRows([]); setNextBefore(null); setSelected(null); setDetail(null);
      setListError("Riwayat brief tidak dapat dimuat. Periksa akses atau coba lagi.");
    }).finally(() => { if (active) setListLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [taskId, before, revision]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setDetail(null); setDetailError(""); setDetailLoading(selected !== null);
    if (selected !== null) taskBriefHistoryService.detail(taskId, selected, controller.signal).then(value => {
      if (active && value.version === selected) setDetail(value);
      else if (active) setDetailError("Versi brief tidak sesuai. Muat ulang riwayat.");
    }).catch(() => { if (active) setDetailError("Versi brief tidak dapat dimuat. Periksa akses atau coba lagi."); })
      .finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [taskId, selected, detailRevision]);

  function refresh() {
    if(restoring || pending.current)return;
    setComparing(false);setConfirm(false);
    setRows([]); setNextBefore(null); setSelected(null); setDetail(null);
    setListLoading(true); setListError(""); setBefore(undefined); setRevision(v => v + 1);
  }
  function choose(version: number) {
    if (version === selected || restoring || pending.current) return;
    setComparing(false);setConfirm(false);
    setDetail(null); setDetailError(""); setDetailLoading(true); setSelected(version);
  }
  const visibleDetail = detail?.version === selected ? detail : null;
  return <section id={panelId} aria-label="Version History" className="min-w-0 space-y-3 rounded-md border bg-background p-3 sm:p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h4 className="text-sm font-semibold">Version History</h4><p className="text-xs text-muted-foreground">Snapshot yang tercatat, bukan brief aktif. Snapshot lama tetap read-only.</p></div>
      <Button type="button" variant="outline" size="sm" disabled={listLoading || restoring} onClick={refresh}><RefreshCw className="size-3.5" aria-hidden="true"/> Muat ulang</Button>
    </div>
    {listError && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{listError}</p><Button type="button" variant="outline" size="sm" onClick={refresh}>Coba lagi</Button></div>}
    {listLoading && !rows.length && <p role="status" className="text-sm text-muted-foreground">Memuat riwayat...</p>}
    {!listLoading && !listError && !rows.length && <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">Belum ada versi brief yang tercatat. Riwayat akan tersedia setelah perubahan yang memenuhi syarat.</p>}
    {rows.length > 0 && <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="min-w-0 space-y-2">
        <ul className="max-h-72 space-y-1 overflow-y-auto p-0.5" aria-label="Daftar versi brief">
          {rows.map((row, index) => <li key={row.id}>
            <button type="button" aria-pressed={selected === row.version} disabled={restoring} onClick={() => choose(row.version)} className={`w-full min-w-0 rounded-md border px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected === row.version ? "border-primary bg-muted" : "border-transparent hover:bg-muted/60"}`}>
              <span className="block font-medium">Version {row.version}{index === 0 && <span className="ml-2 text-xs text-muted-foreground">Terakhir tercatat</span>}</span>
              <span className="block break-words text-xs text-muted-foreground">{sourceLabel(row)} · {actorLabel(row)}</span>
              <span className="block text-xs text-muted-foreground">{recordedAt(row.createdAt)}</span>
            </button>
          </li>)}
        </ul>
        {nextBefore !== null && <Button type="button" variant="outline" size="sm" className="w-full" disabled={listLoading || restoring} onClick={() => { setListLoading(true); setBefore(nextBefore); }}>{listLoading ? "Memuat..." : "Muat versi sebelumnya"}</Button>}
      </div>
      <div className="min-w-0 rounded-md border p-3" aria-live="polite">
        {restoreError&&<div role="alert" className="mb-3 space-y-2 text-sm text-destructive"><p>{restoreError}</p><Button type="button" variant="outline" size="sm" onClick={onRefresh}>Muat ulang detail task</Button></div>}
        {restoring&&<p role="status" className="mb-2 text-sm text-muted-foreground">Memulihkan brief. Jangan mulai edit baru.</p>}
        {detailLoading && <p role="status" className="text-sm text-muted-foreground">Memuat snapshot...</p>}
        {detailError && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{detailError}</p><Button type="button" variant="outline" size="sm" onClick={() => { setDetailError(""); setDetailLoading(true); setDetailRevision(v => v + 1); }}>Coba lagi</Button></div>}
        {visibleDetail && !detailLoading && !detailError && <div className="min-w-0 space-y-3">
          <div className="border-b pb-2"><h5 className="text-sm font-semibold">Version {visibleDetail.version} · Read-only</h5><p className="break-words text-xs text-muted-foreground">{sourceLabel(visibleDetail)} · {actorLabel(visibleDetail)} · {recordedAt(visibleDetail.createdAt)}</p></div>
          <div className="flex flex-wrap gap-2">
            {rows.length>1&&<Button type="button" variant="outline" size="sm" disabled={restoring} aria-expanded={comparing} onClick={()=>{setComparing(v=>!v);setConfirm(false);}}>{comparing?"Tutup Compare":"Compare Version"}</Button>}
            {canRestore&&!comparing&&!restoreNeedsRefresh&&<Button type="button" variant="outline" size="sm" disabled={restoring} aria-expanded={confirm} onClick={()=>setConfirm(v=>!v)}>Restore Version {visibleDetail.version}</Button>}
          </div>
          {confirm&&!comparing&&(canRestore||restoring)&&<section aria-label="Konfirmasi restore" className="space-y-2 rounded-md border p-3 text-sm"><p>Brief aktif akan diganti dengan Version {visibleDetail.version}. Jika berbeda, sistem mencatat versi RESTORE baru. Snapshot lama, referensi, komentar, dan attachment tidak dihapus.</p><p className="text-xs text-muted-foreground">Restore ditolak jika task berubah atau gambar attachment yang diperlukan tidak tersedia.</p><div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" size="sm" disabled={restoring} onClick={()=>setConfirm(false)}>Batal</Button><Button type="button" size="sm" disabled={!canRestore||restoring||restoreNeedsRefresh} onClick={()=>void restoreSelected()}>{restoring?"Memulihkan...":"Konfirmasi Restore"}</Button></div></section>}
          {comparing?<TaskBriefHistoryCompare key={visibleDetail.id} task={task} target={visibleDetail} rows={rows}/>:visibleDetail.briefDocument == null && !visibleDetail.brief ? <p className="text-sm text-muted-foreground">Brief kosong pada versi ini.</p> : <RichBriefView key={visibleDetail.id} document={visibleDetail.briefDocument} fallback={visibleDetail.brief} attachments={task.attachments ?? []}/>}
          <p className="text-xs text-muted-foreground">Attachment menggunakan file task yang masih tersedia saat ini. Nama actor mengikuti data pengguna saat ini. Baseline dicatat saat pertama kali diamati.</p>
        </div>}
        {!detailLoading && !detailError && !visibleDetail && <p className="text-sm text-muted-foreground">Pilih versi untuk melihat snapshot.</p>}
      </div>
    </div>}
  </section>;
}
export function TaskBriefHistory({ task, canRestore, restoring, onRestoring, onRefresh }: { task: TaskDetail } & RestoreProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return <div className="min-w-0 space-y-2">
    <Button type="button" variant="outline" size="sm" disabled={restoring} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(v => !v)}><History className="size-4" aria-hidden="true"/> {open ? "Tutup Version History" : "Version History"}</Button>
    {open && <HistoryPanel key={`${task.id}:${task.updatedAt}`} task={task} panelId={panelId} canRestore={canRestore} restoring={restoring} onRestoring={onRestoring} onRefresh={onRefresh}/>}
  </div>;
}
