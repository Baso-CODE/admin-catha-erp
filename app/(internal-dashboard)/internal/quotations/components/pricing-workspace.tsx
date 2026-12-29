"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText, Pencil, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { leadService, type LeadItem } from "@/app/services/crm/lead.service";
import { quotationService, type QuotationItem } from "@/app/services/crm/quotation.service";
import { quotationPricingService, type PricingInput, type PricingDocument } from "@/app/services/crm/quotation-pricing.service";
import { quotationIdentityService, type DocumentIdentity } from "@/app/services/crm/quotation-identity.service";
import { PricingEditor } from "./pricing-editor";
import { formatMoney, quotationAmountLabel, isSupportedPricing } from "./pricing-utils";

type Action = "SENT" | "APPROVE" | "REJECTED" | "EXPIRED" | "WITHDRAWN";
const actionLabels: Record<Action, string> = { SENT: "Mark as Sent", APPROVE: "Approve Quotation", REJECTED: "Reject", EXPIRED: "Mark as Expired", WITHDRAWN: "Withdraw" };
function PricingSummary({ doc }: { doc: PricingDocument }) {
  return <div className="space-y-4"><div className="grid min-w-0 gap-3 md:grid-cols-2"><section className="min-w-0 space-y-2 rounded-lg border bg-card p-4"><h2 className="font-semibold">Client information (snapshot)</h2><p className="break-words text-sm font-medium">{doc.clientSnapshot.name}</p><p className="break-words text-sm">{doc.clientSnapshot.businessName}</p><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{doc.clientSnapshot.address || "—"}</p><p className="break-all text-xs text-muted-foreground">{doc.clientSnapshot.email || "—"} · {doc.clientSnapshot.phone || "—"}</p></section><section className="space-y-2 rounded-lg border bg-card p-4"><h2 className="font-semibold">Pricing</h2><Badge variant="outline">{doc.mode === "ALTERNATIVE" ? "Alternative Packages" : "Combined Items"}</Badge><p className="text-sm text-muted-foreground">Currency: {doc.currency}</p><p className="text-sm">{doc.packages.length} packages</p>{doc.approvedAt && <p className="text-xs text-muted-foreground">Approved: {new Date(doc.approvedAt).toLocaleString("id-ID", {timeZone:"Asia/Jakarta"})}</p>}</section></div>
    <section className="min-w-0 space-y-3 rounded-lg border bg-card p-4"><h2 className="font-semibold">Offered Packages</h2><div role="region" aria-label="Daftar paket quotation" tabIndex={0} className="w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-md border"><table className="w-full min-w-[620px] text-sm"><thead className="border-b bg-muted/30 text-left text-xs"><tr>{["No", "Package / Services", "Qty", "Unit Price", "Total"].map(x => <th scope="col" key={x} className="p-3">{x}</th>)}</tr></thead><tbody className="divide-y">{doc.packages.map((p,i) => <tr key={p.id}><td className="p-3 align-top">{i+1}</td><td className="max-w-96 p-3 align-top"><p className="break-words font-medium">{p.name}</p>{doc.approvedAt && (doc.mode === "COMBINED" || doc.selectedPackageId === p.id) && <Badge variant="outline" className="mt-1 border-emerald-500/40 text-emerald-600">Approved</Badge>}<ul className="mt-2 space-y-1 text-xs text-muted-foreground">{p.services.map(s => <li key={s.masterServiceId} className="break-words">{s.serviceNameSnapshot} · {s.categoryNameSnapshot ?? "Uncategorized"}</li>)}</ul></td><td className="p-3 align-top">{p.quantity}</td><td className="whitespace-nowrap p-3 align-top tabular-nums">{formatMoney(p.unitPrice)}</td><td className="whitespace-nowrap p-3 align-top font-medium tabular-nums">{formatMoney(p.total)}</td></tr>)}</tbody></table></div></section>
    <section className="space-y-4 rounded-lg border bg-card p-4"><div><h2 className="text-sm font-semibold">Payment Terms</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{doc.paymentTerms || "—"}</p></div><div><h2 className="text-sm font-semibold">Notes</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{doc.notes || "—"}</p></div></section></div>;
}
export function PricingWorkspace({ quotationId, leadId, permissions }: { quotationId?: string; leadId?: string; permissions: string[] }) {
  const router = useRouter();
  const [quote,setQuote] = useState<QuotationItem | null>(null);
  const [lead,setLead] = useState<LeadItem | null>(null);
  const [loading,setLoading] = useState(true);
  const [loadError,setLoadError] = useState<string | null>(null);
  const [revision,setRevision] = useState(0);
  const [editing,setEditing] = useState(!quotationId);
  const [busy,setBusy] = useState(false);
  const [selected,setSelected] = useState("");
  const [action,setAction] = useState<Action | null>(null);
  const [mutationError,setMutationError] = useState<string | null>(null);
  const [issueIdentity,setIssueIdentity]=useState<DocumentIdentity|null>(null);
  const [issueChoice,setIssueChoice]=useState<""|"signed"|"unsigned">("");
  const [issueError,setIssueError]=useState("");
  const lock = useRef(false);
  useEffect(()=>{
    if(action!=="SENT"||!quote)return;
    let active=true;setIssueIdentity(null);setIssueChoice("");setIssueError("");
    quotationIdentityService.document(quote.id).then(r=>{if(!r.success||r.data.quotationUpdatedAt!==quote.updatedAt)throw new Error("Quotation berubah. Refresh terlebih dahulu.");if(active)setIssueIdentity(r.data);}).catch(e=>{if(active)setIssueError(e instanceof Error?e.message:"Gagal memuat identity.");});
    return()=>{active=false;};
  },[action,quote]);
  const canUpdate = permissions.includes("crm.quotation.update");
  const doc = quote?.pricingDocument;
  const hasDoc = doc !== null && doc !== undefined;
  const supported = !hasDoc || isSupportedPricing(doc);
  const canEdit = canUpdate && supported && quote?.status === "DRAFT" && quote._count?.contracts === 0;
  const canProcess = canUpdate && Boolean(doc) && supported && quote?._count?.contracts === 0;
  const actualLeadId = quote?.leadId ?? leadId;
  useEffect(() => {
    let active = true;
    if (quotationId) {
      quotationService.getById(quotationId).then(r => { if (!r.success) throw new Error(r.message || "Gagal memuat quotation."); if (active) { setQuote(r.data); setSelected(""); setLoading(false); } }).catch(e => {if(active) {setLoadError(e instanceof Error ? e.message : "Gagal memuat quotation."); setLoading(false);}});
    } else if (leadId) {
      leadService.getById(leadId).then(r => { if (!r.success) throw new Error(r.message || "Gagal memuat lead."); if (active) {setLead(r.data); setLoading(false);} }).catch(e => {if(active) {setLoadError(e instanceof Error ? e.message : "Gagal memuat lead."); setLoading(false);}});
    } else {setLoadError("Lead atau quotation tidak ditemukan."); setLoading(false);}
    return () => {active = false;};
  }, [quotationId, leadId, revision]);
  function reload() {setLoading(true);setLoadError(null);setMutationError(null);setEditing(!quotationId);setRevision(v=>v+1);}
  async function save(input: PricingInput) {
    if (lock.current || !actualLeadId || (quotationId && (!quote || !canEdit))) throw new Error("Aksi tidak tersedia.");
    lock.current = true;setBusy(true);let navigating = false;
    try {
      const response = quote ? await quotationPricingService.save(quote.id, quote.updatedAt, input) : await quotationPricingService.create(actualLeadId,input);
      if (!response.success || !response.data?.pricingDocument) throw new Error(response.message || "Respons penyimpanan tidak valid.");
      toast.success(`Quotation ${response.data.quotationNo} berhasil disimpan.`);
      if (!quotationId) {navigating = true;router.replace(`/internal/quotations/${encodeURIComponent(response.data.id)}`);return;}
      setEditing(false);reload();
    } catch(e) {throw new Error(`${e instanceof Error ? e.message : "Gagal menyimpan."}${!quotationId ? " Jika koneksi terputus, periksa daftar quotation sebelum mencoba lagi." : " Draft lokal tetap tersedia. Jika data berubah di server, batalkan edit lalu refresh."}`);}
    finally {if (!navigating) {lock.current=false;setBusy(false);}}
  }
  async function confirmAction() {
    if (!quote || !doc || !action || !canProcess || lock.current || editing) return;
    if (action === "APPROVE" && (quote.status !== "SENT" || (doc.mode === "ALTERNATIVE" && !doc.packages.some(p=>p.id===selected)))) return;
    if(action==="SENT"&&(!issueIdentity||issueIdentity.kind!=="DRAFT"||!issueChoice||(issueChoice==="signed"&&!issueIdentity.canSign)))return;
    lock.current=true;setBusy(true);setMutationError(null);
    try {
      const response = action === "APPROVE" ? await quotationPricingService.approve(quote.id,quote.updatedAt,doc.mode === "ALTERNATIVE" ? selected : null) : action==="SENT" ? await quotationIdentityService.issue(quote.id,quote.updatedAt,issueIdentity!.version,issueChoice==="signed") : await quotationPricingService.changeStatus(quote.id,quote.updatedAt,action);
      if (!response.success) throw new Error(response.message || "Aksi gagal.");
      toast.success("Status quotation berhasil diperbarui.");setAction(null);reload();
    } catch(e) {setAction(null);setMutationError(`${e instanceof Error ? e.message : "Aksi gagal."} Refresh untuk memastikan status terbaru sebelum mencoba lagi.`);}
    finally {lock.current=false;setBusy(false);}
  }
  const selectedPackage = doc?.packages.find(p => p.id === selected);
  const approvalValue = doc?.mode === "COMBINED" ? doc.offeredTotal : selectedPackage?.total;
  return <div className="w-full min-w-0 max-w-full space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><Link href="/internal/quotations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4"/>Quotations</Link><h1 className="mt-2 break-words text-2xl font-semibold tracking-tight">{quotationId ? quote?.quotationNo ?? "Quotation Packages" : "Create Package Quotation"}</h1><p className="mt-1 text-sm text-muted-foreground">{quotationId ? "Kelola paket, pricing, dan status penawaran." : "Buat penawaran dengan paket layanan dan nominal yang tervalidasi."}</p></div><div className="flex flex-wrap items-center gap-2"><Button asChild variant="outline"><Link href="/internal/user-guide/quotation" prefetch={false} target="_blank" rel="noopener noreferrer" aria-label="Lihat Panduan (tab baru)">Lihat Panduan</Link></Button>{quotationId && !editing && <>{canUpdate && <Button asChild variant="outline"><Link href="/internal/quotations/identity">Company Identity</Link></Button>}{quote && doc && supported && !loading && !loadError && !busy && <Button asChild><Link href={`/internal/quotation-preview/${encodeURIComponent(quote.id)}`}><FileText className="size-4"/>Preview Quotation</Link></Button>}<Button type="button" variant="outline" disabled={busy || loading} onClick={reload}><RefreshCw className="size-4"/>Refresh</Button></>}</div></div>
    {loading ? <p role="status" className="rounded-lg border p-8 text-sm text-muted-foreground">Memuat quotation...</p> : loadError ? <div role="alert" className="space-y-3 rounded-lg border p-5"><p className="text-sm text-destructive">{loadError}</p><Button variant="outline" type="button" onClick={reload}>Coba lagi</Button></div> : !supported ? <p role="alert" className="rounded-lg border p-4 text-destructive">Versi pricing document tidak didukung. Jangan melakukan perubahan.</p> : editing && actualLeadId && (!quotationId || canEdit) ? <>
      {!quotationId && lead && <section className="rounded-lg border bg-card p-4"><h2 className="text-sm font-semibold">Client information</h2><p className="mt-2 break-words font-medium">{lead.company} · {lead.pic}</p><p className="break-words text-sm text-muted-foreground">{lead.address ?? "—"}</p><p className="break-all text-xs text-muted-foreground">{lead.email ?? "—"} · {lead.phone}</p><p className="mt-2 text-xs text-muted-foreground">Server menyimpan snapshot informasi Lead ketika Draft disimpan.</p></section>}
      {quotationId && doc && <section className="rounded-lg border bg-card p-4"><h2 className="text-sm font-semibold">Client information (current snapshot)</h2><p className="mt-2 break-words font-medium">{doc.clientSnapshot.businessName} · {doc.clientSnapshot.name}</p><p className="break-words text-sm text-muted-foreground">{doc.clientSnapshot.address ?? "—"}</p><p className="text-xs text-muted-foreground">Saving a Draft refreshes the client snapshot from the current Lead.</p></section>}
      <PricingEditor key={quote?.updatedAt ?? actualLeadId} quote={quote ?? undefined} leadId={actualLeadId} busy={busy} onSave={save} onCancel={()=>quotationId ? setEditing(false) : router.push("/internal/quotations")}/>
    </> : quote ? <>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"><div><p className="text-xs text-muted-foreground">Version {quote.version} · {new Date(quote.createdAt).toLocaleDateString("id-ID", {timeZone:"Asia/Jakarta"})}</p><p className="mt-1 text-xl font-semibold">{quotationAmountLabel(quote)}</p><Badge variant="outline" className="mt-2">{quote.status}</Badge></div>{canEdit && <Button type="button" variant="outline" disabled={busy} onClick={()=>{setMutationError(null);setEditing(true);}}><Pencil className="size-4"/>{doc ? "Edit Packages" : "Configure Packages"}</Button>}</section>
      {doc ? <PricingSummary doc={doc}/> : <section className="space-y-2 rounded-lg border bg-card p-4"><h2 className="flex items-center gap-2 font-semibold"><FileText className="size-4"/>Legacy quotation</h2><p className="text-sm text-muted-foreground">Belum memiliki pricing document. Harga per paket tidak tersedia.</p>{quote.serviceItems?.map(s=><p key={s.id} className="break-words text-sm">{s.serviceNameSnapshot}</p>)}</section>}
      {canProcess && doc && ["DRAFT","SENT"].includes(quote.status) && <section className="space-y-3 rounded-lg border bg-card p-4"><h2 className="font-semibold">Quotation Workflow</h2>{quote.status === "DRAFT" ? <p className="text-sm text-muted-foreground">Mark as Sent mengunci isi penawaran. Ini hanya perubahan status, tidak mengirim email kepada client.</p> : <><p className="text-sm text-muted-foreground">Catat persetujuan client secara internal. Pastikan paket yang dipilih sesuai persetujuan aktual.</p>{doc.mode === "ALTERNATIVE" && <fieldset disabled={busy} className="space-y-2"><legend className="mb-2 text-sm font-medium">Pilih paket yang disetujui</legend>{doc.packages.map(p=><label key={p.id} className="flex items-start gap-3 rounded-md border p-3"><input type="radio" name="approved-package" checked={selected===p.id} onChange={()=>setSelected(p.id)} className="mt-1 size-4 accent-primary"/><span className="min-w-0 flex-1 break-words text-sm font-medium">{p.name}</span><span className="text-sm tabular-nums">{formatMoney(p.total)}</span></label>)}</fieldset>}<p className="text-sm">Approved amount: <strong>{approvalValue == null ? "Pilih paket" : formatMoney(approvalValue)}</strong></p></>}
        <div className="flex flex-wrap gap-2">{quote.status === "DRAFT" ? <Button disabled={busy || Boolean(mutationError)} onClick={()=>{setIssueIdentity(null);setIssueChoice("");setIssueError("");setAction("SENT");}}>Mark as Sent</Button> : <><Button disabled={busy || Boolean(mutationError) || approvalValue == null} onClick={()=>setAction("APPROVE")}>Approve Quotation</Button><Button variant="outline" disabled={busy || Boolean(mutationError)} onClick={()=>setAction("REJECTED")}>Reject</Button><Button variant="outline" disabled={busy || Boolean(mutationError)} onClick={()=>setAction("EXPIRED")}>Mark as Expired</Button></>}<Button variant="outline" disabled={busy || Boolean(mutationError)} onClick={()=>setAction("WITHDRAWN")}>Withdraw</Button></div></section>}
      {mutationError && <p role="alert" className="rounded-lg border p-3 text-sm text-destructive">{mutationError}</p>}
    </> : null}
    <AlertDialog open={Boolean(action)} onOpenChange={open=>{if(!open&&!lock.current)setAction(null);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{action ? actionLabels[action] : "Konfirmasi"}?</AlertDialogTitle><AlertDialogDescription>{action === "APPROVE" ? `Konfirmasi persetujuan ${doc?.mode === "ALTERNATIVE" ? selectedPackage?.name ?? "paket" : "seluruh paket"} senilai ${approvalValue == null ? "—" : formatMoney(approvalValue)}. Nominal dan layanan yang disetujui menjadi dasar Contract.` : action === "SENT" ? "Isi penawaran tidak dapat diubah lagi setelah status Sent. Tidak ada email yang dikirim otomatis." : "Status terminal ini tidak dapat dikembalikan ke Draft."}</AlertDialogDescription></AlertDialogHeader>{action==="SENT"&&<div className="space-y-3 text-sm">{issueError?<p role="alert" className="text-destructive">{issueError}</p>:!issueIdentity?<p role="status">Memuat identitas...</p>:issueIdentity.kind!=="DRAFT"?<p role="alert">OWNER harus mengatur <Link className="underline" href="/internal/quotations/identity">Company Identity</Link> terlebih dahulu.</p>:<><p className="font-medium break-words">{issueIdentity.snapshot?.company.name}</p><p className="whitespace-pre-wrap break-words text-muted-foreground">{issueIdentity.snapshot?.company.address}</p><fieldset disabled={busy} className="space-y-2"><legend className="font-medium">Pilih penerbitan</legend><label className="flex gap-2"><input type="radio" name="issue-choice" checked={issueChoice==="unsigned"} onChange={()=>setIssueChoice("unsigned")}/>Terbitkan tanpa tanda tangan</label>{issueIdentity.canSign&&<label className="flex gap-2"><input type="radio" name="issue-choice" checked={issueChoice==="signed"} onChange={()=>setIssueChoice("signed")}/><span>Saya menyetujui penggunaan tanda tangan saya ({issueIdentity.signatoryName}, {issueIdentity.signatoryTitle}) pada quotation ini.</span></label>}</fieldset>{!issueIdentity.canSign&&<p className="text-xs text-muted-foreground">Signature hanya dapat digunakan oleh penandatangan yang ditunjuk dan memiliki signature aktif.</p>}<p className="text-xs text-muted-foreground">Identitas dan signature akan dikunci dalam snapshot.</p></>}</div>}<AlertDialogFooter><AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel><Button type="button" disabled={busy || !action || (action==="SENT"&&(!issueChoice||issueIdentity?.kind!=="DRAFT"||Boolean(issueError)))} onClick={()=>void confirmAction()}>{busy ? "Memproses..." : "Konfirmasi"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
