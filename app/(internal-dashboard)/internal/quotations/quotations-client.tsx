"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, FileText, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { quotationService, type QuotationItem } from "@/app/services/crm/quotation.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { EditQuotationModal } from "../crm/[id]/components/edit-quotation-modal";
import { QuotationDetailModal } from "../crm/[id]/components/quotation-detail-modal";
import { quotationAmountLabel } from "./components/pricing-utils";
import { QuotationLeadPicker } from "./components/quotation-lead-picker";

const LIMIT = 10;
const STATUSES = ["DRAFT", "SENT", "APPROVED", "REJECTED", "EXPIRED", "WITHDRAWN"] as const;
type StatusFilter = "ALL" | (typeof STATUSES)[number];
type ListResult = { key: string; rows: QuotationItem[]; total: number; totalPages: number; error?: string };

function money(value: number | string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 }).format(amount) : "—";
}
function formatDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(date) : "—";
}
function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    APPROVED: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    SENT: "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    REJECTED: "border-destructive/20 bg-destructive/10 text-destructive",
    EXPIRED: "border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400",
  };
  return <Badge variant="outline" className={colors[status] ?? ""}>{status.charAt(0) + status.slice(1).toLowerCase()}</Badge>;
}

export function QuotationsClient({ permissions }: { permissions: string[] }) {
  const canReadLead = permissions.includes("crm.lead.read");
  const canCreate = permissions.includes("crm.quotation.create");
  const canUpdate = permissions.includes("crm.quotation.update");
  const canDelete = permissions.includes("crm.quotation.delete");
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<ListResult | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuotationItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteLock = useRef(false);
  const requestKey = JSON.stringify([search, status, page, revision]);
  const current = result?.key === requestKey ? result : null;
  const loading = !current;
  const refresh = () => setRevision((value) => value + 1);

  useEffect(() => {
    let active = true;
    quotationService.getAll({ search: search || undefined, status: status === "ALL" ? undefined : status, page, limit: LIMIT })
      .then((response) => {
        if (!active) return;
        if (!response.success) throw new Error(response.message || "Gagal memuat quotation.");
        const totalPages = Math.max(1, response.meta.totalPages);
        if (page > totalPages) { setPage(totalPages); return; }
        setResult({ key: requestKey, rows: response.data, total: response.meta.total, totalPages });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setResult({ key: requestKey, rows: [], total: 0, totalPages: 1, error: error instanceof Error ? error.message : "Gagal memuat quotation." });
      });
    return () => { active = false; };
  }, [requestKey, search, status, page]);

  function resetFilters() { setDraft(""); setSearch(""); setStatus("ALL"); setPage(1); refresh(); }
  function created() { setShowCreate(false); resetFilters(); }

  async function confirmDelete() {
    const target = deleteTarget;
    if (!target || deleteLock.current || !canDelete || target.status !== "DRAFT" || target._count?.contracts !== 0) return;
    deleteLock.current = true;
    setDeleting(true);
    try {
      const response = await quotationService.remove(target.id);
      if (!response.success) throw new Error(response.message || "Gagal menghapus quotation.");
      toast.success(response.message || "Quotation berhasil dihapus.");
      setDeleteTarget(null);
      refresh();
    } catch (error) {
      toast.error("Gagal menghapus quotation", { description: error instanceof Error ? error.message : "Terjadi kesalahan pada server." });
    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">CRM & Sales</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Quotations</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kelola penawaran harga dan layanan untuk lead yang dapat Anda akses.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/internal/user-guide/quotation" prefetch={false}>Lihat Panduan</Link></Button>
          <Button type="button" size="icon" variant="outline" aria-label="Refresh quotation" title="Refresh quotation" onClick={refresh} disabled={loading || deleting}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} /></Button>
          {canCreate && canReadLead && <Button type="button" aria-expanded={showCreate} onClick={() => setShowCreate((open) => !open)}><Plus className="size-4" />{showCreate ? "Tutup pilihan lead" : "Tambah Quotation"}</Button>}
        </div>
      </div>
      {canCreate && !canReadLead && <p className="rounded-md border p-3 text-xs text-muted-foreground">Pemilihan lead pada halaman ini memerlukan permission crm.lead.read. Hubungi administrator jika akses tersebut diperlukan.</p>}
      {canUpdate && <div><a className="inline-flex rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted" href="/internal/quotations/identity">Company Identity &amp; Signature</a></div>}
      {canCreate && canReadLead && showCreate && <QuotationLeadPicker onSuccess={created} canCreatePriced={canUpdate} />}
      <section className="w-full min-w-0 max-w-full space-y-4 rounded-lg border bg-card p-4 sm:p-5" aria-label="Daftar quotation">
        <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(draft.trim()); refresh(); }}>
          <div className="relative min-w-0 flex-1 basis-44">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input className="pl-9" aria-label="Cari nomor quotation atau perusahaan" placeholder="Cari nomor quotation atau perusahaan..." value={draft} onChange={(event) => setDraft(event.target.value)} />
          </div>
          <Select value={status} onValueChange={(value) => { setStatus(value as StatusFilter); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Filter status quotation"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">Semua Status</SelectItem>{STATUSES.map((value) => <SelectItem key={value} value={value}>{value.charAt(0) + value.slice(1).toLowerCase()}</SelectItem>)}</SelectContent>
          </Select>
          <Button type="submit" variant="outline">Cari</Button>
          <Button type="button" variant="ghost" onClick={resetFilters}>Reset</Button>
        </form>
        {loading ? <div role="status" className="space-y-2"><span className="sr-only">Memuat quotation</span>{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-14 animate-pulse rounded-md bg-muted" />)}</div> : current.error ? (
          <div role="alert" className="space-y-3 rounded-md border p-6 text-center"><p className="text-sm font-medium">Gagal memuat quotation</p><p className="text-sm text-muted-foreground">{current.error}</p><Button type="button" size="sm" variant="outline" onClick={refresh}>Coba lagi</Button></div>
        ) : (
          <>
            <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-md border" role="region" aria-label="Tabel quotation" tabIndex={0}>
              <table className="w-full min-w-[1000px] text-sm">
                <thead className="border-b bg-muted/30 text-left text-xs text-muted-foreground"><tr>{["Quotation No", "Lead / Company", "Date", "Services", "Amount (IDR)", "Status", "Contract", "Aksi"].map((label) => <th scope="col" key={label} className="px-3 py-3 font-medium">{label}</th>)}</tr></thead>
                <tbody className="divide-y">
                  {current.rows.length === 0 ? <tr><td colSpan={8} className="p-10 text-center"><FileText className="mx-auto mb-2 size-8 text-muted-foreground" aria-hidden="true" /><p className="font-medium">Belum ada quotation</p><p className="mt-1 text-xs text-muted-foreground">Coba ubah filter atau buat quotation baru.</p></td></tr> : current.rows.map((quote) => (
                    <tr key={quote.id} className="hover:bg-muted/20">
                      <td className="px-3 py-3 align-top"><p className="font-medium">{quote.quotationNo}</p><p className="text-xs text-muted-foreground">v{quote.version}</p></td>
                      <td className="max-w-64 px-3 py-3 align-top [overflow-wrap:anywhere]">
                        {canReadLead && quote.lead ? <Link className="font-medium hover:underline" href={`/internal/crm/${encodeURIComponent(quote.leadId)}`}>{quote.lead.company}</Link> : <p className="font-medium">{quote.lead?.company ?? "—"}</p>}
                        <p className="text-xs text-muted-foreground">{quote.lead?.leadCode ?? ""}{quote.lead?.pic ? ` · ${quote.lead.pic}` : ""}</p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 align-top">{formatDate(quote.createdAt)}</td>
                      <td className="px-3 py-3 align-top"><Badge variant="outline">{quote.serviceItems?.length ?? 0} Services</Badge></td>
                      <td className="whitespace-nowrap px-3 py-3 align-top font-medium tabular-nums">{quote.pricingDocument ? quotationAmountLabel(quote) : money(quote.amount)}</td>
                      <td className="px-3 py-3 align-top"><StatusBadge status={quote.status} /></td>
                      <td className="px-3 py-3 align-top tabular-nums">{quote._count?.contracts ?? "—"}</td>
                      <td className="w-44 px-2 py-2 align-top">
                        <div className="flex flex-col items-stretch gap-1">
                          {quote.pricingDocument ? (
                            <Button asChild variant="ghost" size="sm" className="justify-start"><Link href={`/internal/quotations/${encodeURIComponent(quote.id)}`}>Detail & Packages</Link></Button>
                          ) : (
                            <><QuotationDetailModal quotation={quote} />
                            {canUpdate && <EditQuotationModal quotation={quote} onSuccess={refresh} />}
                            {canUpdate && quote.status === "DRAFT" && quote._count?.contracts === 0 && <Button asChild variant="ghost" size="sm" className="justify-start"><Link href={`/internal/quotations/${encodeURIComponent(quote.id)}`}>Configure Packages</Link></Button>}</>
                          )}
                          {canDelete && quote.status === "DRAFT" && quote._count?.contracts === 0 && <Button type="button" variant="ghost" size="sm" className="justify-start text-destructive" onClick={() => setDeleteTarget(quote)}><Trash2 className="size-4" />Hapus Quotation</Button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">{current.total} quotation ditemukan</p>
              <div className="flex items-center gap-2"><Button type="button" size="icon" variant="outline" disabled={page <= 1} aria-label="Halaman sebelumnya" onClick={() => setPage((v) => v - 1)}><ChevronLeft className="size-4" /></Button><span className="text-xs text-muted-foreground">{page} / {current.totalPages}</span><Button type="button" size="icon" variant="outline" disabled={page >= current.totalPages} aria-label="Halaman berikutnya" onClick={() => setPage((v) => v + 1)}><ChevronRight className="size-4" /></Button></div>
            </div>
          </>
        )}
      </section>
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!open && !deleteLock.current) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Hapus quotation?</AlertDialogTitle><AlertDialogDescription>Quotation {deleteTarget?.quotationNo} akan dihapus permanen. Hanya Draft tanpa contract yang dapat dihapus. Server akan memeriksa kembali aturan ini.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel><Button type="button" variant="destructive" disabled={deleting || !deleteTarget || !canDelete} onClick={() => void confirmDelete()}>{deleting ? "Menghapus..." : "Hapus Quotation"}</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
