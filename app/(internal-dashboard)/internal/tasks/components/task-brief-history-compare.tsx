"use client";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { taskBriefHistoryService, type BriefVersionMetadata, type BriefVersionDetail } from "@/app/services/task-brief-history.service";
import type { TaskDetail } from "@/app/services/task.service";
import { RichBriefView } from "./task-rich-brief";
import { compareSnapshots } from "./brief-history-compare-contract";

function Preview({ task, detail, label }: {task:TaskDetail; detail:BriefVersionDetail;label:string}) {
  return <section className="min-w-0 space-y-2 rounded-md border p-3"><h6 className="text-sm font-semibold">{label} · Version {detail.version}</h6>
    {detail.briefDocument == null && !detail.brief ? <p className="text-sm text-muted-foreground">Brief kosong.</p> : <RichBriefView key={detail.id} document={detail.briefDocument} fallback={detail.brief} attachments={task.attachments ?? []}/>}
  </section>;
}
export function TaskBriefHistoryCompare({ task, target, rows }: {task:TaskDetail;target:BriefVersionDetail;rows:BriefVersionMetadata[]}) {
  const [from,setFrom] = useState<number|null>(()=>rows.find(r=>r.version<target.version)?.version ?? rows.find(r=>r.version!==target.version)?.version ?? null);
  const [detail,setDetail] = useState<BriefVersionDetail|null>(null);
  const [loading,setLoading] = useState(from!==null);
  const [error,setError] = useState("");
  const [revision,setRevision] = useState(0);
  useEffect(()=>{
    const controller = new AbortController(); let active=true;
    setDetail(null);setError("");setLoading(from!==null);
    if(from!==null) taskBriefHistoryService.detail(task.id,from,controller.signal).then(value=>{
      if(active && value.version===from) setDetail(value); else if(active) setError("Versi pembanding tidak sesuai.");
    }).catch(()=>{if(active)setError("Versi pembanding tidak dapat dimuat.");}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;controller.abort();};
  },[task.id,from,revision]);
  const visible=detail?.version===from?detail:null;
  const result=useMemo(()=>{if(!visible)return null;try{return {diff:compareSnapshots(visible,target),error:""};}catch{return {diff:null,error:"Snapshot tidak dapat dibandingkan otomatis. Periksa preview kedua versi."};}},[visible,target]);
  return <section aria-label="Compare Version" className="min-w-0 space-y-3">
    <div className="space-y-1"><label className="block text-xs font-medium">Dari versi pembanding<select aria-label="Versi pembanding" className="mt-1 w-full min-w-0 rounded-md border bg-background p-2 text-sm" value={from??""} onChange={e=>{setDetail(null);setError("");setLoading(!!e.target.value);setFrom(e.target.value?Number(e.target.value):null);}}><option value="">Pilih versi</option>{rows.filter(r=>r.version!==target.version).map(r=><option key={r.id} value={r.version}>Version {r.version}</option>)}</select></label><p className="text-xs text-muted-foreground">Ke Version {target.version} (versi terpilih). Muat riwayat sebelumnya untuk pilihan tambahan.</p></div>
    {loading&&<p role="status" className="text-sm text-muted-foreground">Memuat pembanding...</p>}
    {error&&<div role="alert" className="space-y-2 text-sm text-destructive"><p>{error}</p><Button type="button" size="sm" variant="outline" onClick={()=>{setError("");setLoading(true);setRevision(v=>v+1);}}>Coba lagi</Button></div>}
    {visible&&!loading&&!error&&<>
      {result?.error&&<p role="status" className="text-sm text-muted-foreground">{result.error}</p>}
      {result?.diff&&<div role="status" className="rounded-md border bg-muted/30 p-3 text-sm">{result.diff.identical?"Kedua snapshot identik.":result.diff.textChanged?(result.diff.documentChanged?"Teks dan struktur rich brief berbeda.":"Teks brief berbeda."):"Teks sama, tetapi format atau struktur rich brief berbeda."}</div>}
      <div className="grid min-w-0 gap-2 xl:grid-cols-2"><Preview task={task} detail={visible} label="Dari"/><Preview task={task} detail={target} label="Ke"/></div>
      {result?.diff&&!result.diff.identical&&<div className="space-y-2"><h6 className="text-sm font-medium">Perubahan teks per baris</h6>{result.diff.lines===null?<p className="text-xs text-muted-foreground">Dokumen terlalu besar untuk diff baris. Preview dua versi tetap tersedia.</p>:result.diff.lines.some(line=>line.kind!=="same")?<div className="max-h-80 overflow-auto rounded-md border p-2 text-xs font-mono">{result.diff.lines.map((line,index)=><div key={index} className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${line.kind==="added"?"bg-green-500/10 text-green-700 dark:text-green-300":line.kind==="removed"?"bg-red-500/10 text-red-700 dark:text-red-300":"text-muted-foreground"}`}><span aria-label={line.kind==="added"?"Ditambah":line.kind==="removed"?"Dihapus":"Tidak berubah"}>{line.kind==="added"?"+ ":line.kind==="removed"?"− ":"  "}</span>{line.text||"(baris kosong)"}</div>)}</div>:<p className="text-xs text-muted-foreground">Tidak ada perubahan baris yang terlihat. Periksa struktur, format atau newline pada preview.</p>}</div>}
      <p className="text-xs text-muted-foreground">Diff baris membandingkan teks; perbedaan format, tabel, checklist, hyperlink, dan attachment dilihat pada preview. Tidak ada perubahan data.</p>
    </>}
  </section>;
}
