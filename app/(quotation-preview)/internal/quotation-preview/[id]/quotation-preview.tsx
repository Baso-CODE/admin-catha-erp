"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { quotationService } from "@/app/services/crm/quotation.service";
import { buildDocument, type DocumentModel } from "./document-model";
import { QuotationDocument } from "./quotation-document";

type Result = { model: DocumentModel; error: null } | { model: null; error: string };
const A4_WIDTH = 210 * 96 / 25.4;
const A4_HEIGHT = 297 * 96 / 25.4;
function PaperViewer({ model }: { model: DocumentModel }) {
  const region = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(true);
  const [available, setAvailable] = useState(A4_WIDTH);
  const [size, setSize] = useState({ width: A4_WIDTH, height: A4_HEIGHT });
  useEffect(() => {
    const host = region.current, paper = sheet.current;
    if (!host || !paper) return;
    function measure() {
      if (!host || !paper) return;
      setAvailable(Math.max(1, host.clientWidth - 32));
      setSize({ width: paper.offsetWidth, height: paper.offsetHeight });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host); observer.observe(paper);
    return () => observer.disconnect();
  }, []);
  const scale = fit ? Math.min(1, available / size.width) : 1;
  return <div className="w-full min-w-0 max-w-full space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">A4 portrait · {Math.round(scale * 100)}% · Preview only</p><div className="flex gap-2"><Button size="sm" variant={fit ? "default" : "outline"} aria-pressed={fit} onClick={()=>setFit(true)}>Fit to width</Button><Button size="sm" variant={!fit ? "default" : "outline"} aria-pressed={!fit} onClick={()=>setFit(false)}>100%</Button></div></div>
    <div ref={region} role="region" aria-label="Quotation document preview" tabIndex={0} className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border bg-muted p-4">
      <div style={{width: size.width * scale, height: size.height * scale, margin: "0 auto", position: "relative", overflow:"hidden"}}><div ref={sheet} style={{width: "210mm", position:"absolute", top:0, left:0, transform:`scale(${scale})`, transformOrigin:"top left"}}><QuotationDocument model={model}/></div></div>
    </div>
    <p className="text-xs text-muted-foreground">Konten panjang dapat melebihi tinggi satu lembar. Pembagian halaman dan PDF final akan ditambahkan pada Q5.</p>
  </div>;
}
export function QuotationPreview({ quotationId }: { quotationId: string }) {
  const [revision,setRevision] = useState(0);
  const [result,setResult] = useState<Result | null>(null);
  const [loading,setLoading] = useState(true);
  useEffect(()=>{
    let active=true;
    quotationService.getById(quotationId).then(response=>{
      if (!response.success || !response.data || response.data.id !== quotationId) throw new Error("Quotation tidak tersedia.");
      const model=buildDocument(response.data);
      if(active){setResult({model,error:null});setLoading(false);}
    }).catch(e=>{if(active){setResult({model:null,error:e instanceof Error ? e.message : "Gagal memuat quotation."});setLoading(false);}});
    return ()=>{active=false;};
  },[quotationId,revision]);
  function reload(){setLoading(true);setResult(null);setRevision(n=>n+1);}
  return <main className="min-h-screen w-full min-w-0 max-w-full bg-background p-4 sm:p-6"><div className="mx-auto w-full min-w-0 max-w-5xl space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><Link href={`/internal/quotations/${encodeURIComponent(quotationId)}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4"/>Kembali ke Quotation</Link><h1 className="mt-2 text-xl font-semibold">Quotation Preview</h1><p className="text-sm text-muted-foreground">{result?.model?.number ?? "A4 document"} · Unsigned preview</p></div><Button variant="outline" disabled={loading} onClick={reload}><RefreshCw className="size-4"/>Refresh</Button></header>
    {loading ? <p role="status" className="rounded-lg border p-8 text-sm text-muted-foreground">Memuat dokumen...</p> : result?.error ? <div role="alert" className="space-y-3 rounded-lg border p-5"><p className="text-sm text-destructive">{result.error}</p><Button variant="outline" onClick={reload}>Coba lagi</Button></div> : result?.model ? <PaperViewer model={result.model}/> : null}
  </div></main>;
}
