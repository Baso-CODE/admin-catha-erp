"use client";
import { sessionQuotationPdfFetch } from "@/lib/session-refresh";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Printer, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { quotationService } from "@/app/services/crm/quotation.service";
import { buildDocument } from "./document-model";
import { quotationIdentityService } from "@/app/services/crm/quotation-identity.service";
import { attachIdentity, type IdentityDocumentModel } from "./identity-model";
import { pdfFilename } from "./document-html";
import { QuotationDocument } from "./quotation-document";

type Result = { model: IdentityDocumentModel; updatedAt: string; error: null } | { model: null; error: string };
const A4_WIDTH = 210 * 96 / 25.4;
const A4_HEIGHT = 297 * 96 / 25.4;
function PaperViewer({ model }: { model: IdentityDocumentModel }) {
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
  return <div className="w-full min-w-0 max-w-full space-y-3 cq-print-shell">
    <div className="cq-print-hide flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">A4 portrait · {Math.round(scale * 100)}%</p><div className="flex gap-2"><Button size="sm" variant={fit ? "default" : "outline"} aria-pressed={fit} onClick={()=>setFit(true)}>Fit to width</Button><Button size="sm" variant={!fit ? "default" : "outline"} aria-pressed={!fit} onClick={()=>setFit(false)}>100%</Button></div></div>
    <div ref={region} role="region" aria-label="Quotation document preview" tabIndex={0} className="cq-print-region w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-lg border bg-muted p-4">
      <div className="cq-print-frame" style={{width: size.width * scale, height: size.height * scale, margin: "0 auto", position: "relative", overflow:"hidden"}}><div className="cq-print-sheet" ref={sheet} style={{width: "210mm", position:"absolute", top:0, left:0, transform:`scale(${scale})`, transformOrigin:"top left"}}><QuotationDocument model={model}/></div></div>
    </div>
    <p className="cq-print-hide text-xs text-muted-foreground">Cetak menggunakan A4 portrait, skala 100%, dan nonaktifkan header/footer browser. Preview dapat memanjang; halaman fisik dibagi saat cetak atau ekspor PDF.</p>
  </div>;
}
export function QuotationPreview({ quotationId }: { quotationId: string }) {
  const [revision,setRevision] = useState(0);
  const [result,setResult] = useState<Result | null>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [exportError,setExportError] = useState("");
  const exportLock = useRef(false);
  const printRoot = useRef<HTMLElement>(null);
  useEffect(()=>{
    let active=true;
    Promise.all([quotationService.getById(quotationId),quotationIdentityService.document(quotationId)]).then(([response,identity])=>{
      if (!response.success || !response.data || response.data.id !== quotationId) throw new Error("Quotation tidak tersedia.");
      if(!identity.success) throw new Error("Gagal memuat identitas dokumen.");
      const model=attachIdentity(buildDocument(response.data),identity.data,response.data.updatedAt);
      if(active){setResult({model,updatedAt:response.data.updatedAt,error:null});setLoading(false);}
    }).catch(e=>{if(active){setResult({model:null,error:e instanceof Error ? e.message : "Gagal memuat quotation."});setLoading(false);}});
    return ()=>{active=false;};
  },[quotationId,revision]);
  function reload(){if(exportLock.current)return;setExportError("");setLoading(true);setResult(null);setRevision(n=>n+1);}
  async function exportPdf() {
    if (exportLock.current || loading || !result?.model) return;
    exportLock.current = true; setBusy(true); setExportError("");
    try {
      const response = await sessionQuotationPdfFetch(`/internal/quotation-preview/${encodeURIComponent(quotationId)}/pdf?expectedUpdatedAt=${encodeURIComponent(result.updatedAt)}&identityVersion=${encodeURIComponent(result.model.identity!.version)}`);
      if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.message || "PDF gagal diunduh. Coba refresh preview.");
      }
      const blob = await response.blob();
      if (!blob.size) throw new Error("PDF kosong.");
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = pdfFilename(result.model.number);
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) { setExportError(e instanceof Error ? e.message : "PDF gagal diunduh."); }
    finally { exportLock.current = false; setBusy(false); }
  }
  function printDocument() {
    if (loading || busy || !result?.model) return;
    const images = Array.from(printRoot.current?.querySelectorAll<HTMLImageElement>(".cq-logo, .cq-signatureImage") ?? []);
    if (!images.length || images.some(image=>!image.complete||!image.naturalWidth)) { setExportError("Aset dokumen belum berhasil dimuat. Refresh preview sebelum mencetak."); return; }
    setExportError("");
    // Print the exact loaded snapshot. CSS removes viewer transforms and controls.
    const previousTitle = document.title;
    document.title = pdfFilename(result.model.number).replace(/\.pdf$/, "");
    try { window.print(); } finally { document.title = previousTitle; }
  }
  return <main ref={printRoot} className="cq-print-root min-h-screen w-full min-w-0 max-w-full bg-background p-4 sm:p-6"><div className="mx-auto w-full min-w-0 max-w-5xl space-y-4 cq-print-shell">
    <header className="cq-print-hide flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><Link href={`/internal/quotations/${encodeURIComponent(quotationId)}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4"/>Kembali ke Quotation</Link><h1 className="mt-2 text-xl font-semibold">Quotation Preview</h1><p className="text-sm text-muted-foreground">{result?.model?.number ?? "A4 document"} · {result?.model?.identity?.snapshot?.signatory ? "Signed snapshot" : "Unsigned preview"}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={loading || busy} onClick={reload}><RefreshCw className="size-4"/>Refresh</Button><Button variant="outline" disabled={loading || busy || !result?.model} onClick={printDocument}><Printer className="size-4"/>Print</Button><Button disabled={loading || busy || !result?.model} onClick={()=>void exportPdf()}>{busy ? <Loader2 className="size-4 animate-spin"/> : <Download className="size-4"/>}{busy ? "Membuat PDF..." : "Download PDF"}</Button></div></header>
    {exportError && <p role="alert" className="cq-print-hide rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{exportError}</p>}
    {loading ? <p role="status" className="rounded-lg border p-8 text-sm text-muted-foreground">Memuat dokumen...</p> : result?.error ? <div role="alert" className="space-y-3 rounded-lg border p-5"><p className="text-sm text-destructive">{result.error}</p><Button variant="outline" onClick={reload}>Coba lagi</Button></div> : result?.model ? <PaperViewer model={result.model}/> : null}
  </div></main>;
}
