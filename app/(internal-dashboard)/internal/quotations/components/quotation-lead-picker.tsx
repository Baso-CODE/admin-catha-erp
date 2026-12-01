"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { leadService, type LeadListItem } from "@/app/services/crm/lead.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreateQuotationModal } from "../../crm/[id]/components/create-quotation-modal";

const LIMIT = 10;
type LeadResult = {
  key: string;
  rows: LeadListItem[];
  totalPages: number;
  error?: string;
};

export function QuotationLeadPicker({ onSuccess, canCreatePriced = false }: { onSuccess: () => void; canCreatePriced?: boolean }) {
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const [result, setResult] = useState<LeadResult | null>(null);
  const key = JSON.stringify([search, page, revision]);
  const current = result?.key === key ? result : null;
  const loading = !current;
  const selected = current?.rows.find((lead) => lead.id === selectedId);

  useEffect(() => {
    let active = true;
    leadService.getAll({ search: search || undefined, page, limit: LIMIT })
      .then((response) => {
        if (!active) return;
        if (!response.success) throw new Error(response.message || "Gagal memuat lead.");
        const totalPages = Math.max(1, response.meta.totalPages);
        if (page > totalPages) { setSelectedId(""); setPage(totalPages); return; }
        setResult({ key, rows: response.data, totalPages });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setResult({ key, rows: [], totalPages: 1, error: error instanceof Error ? error.message : "Gagal memuat lead." });
      });
    return () => { active = false; };
  }, [key, search, page]);

  function goTo(next: number) {
    setSelectedId("");
    setPage(next);
  }

  return (
    <section className="min-w-0 space-y-4 rounded-lg border bg-card p-4 sm:p-5" aria-label="Pilih lead untuk quotation">
      <div>
        <h2 className="text-sm font-semibold">Quotation baru</h2>
        <p className="mt-1 text-xs text-muted-foreground">Pilih lead terlebih dahulu, lalu isi penawaran. Sistem tetap memvalidasi akses create quotation.</p>
      </div>
      <form className="flex min-w-0 flex-wrap items-center gap-2" onSubmit={(event) => {
        event.preventDefault();
        setSelectedId("");
        setPage(1);
        setSearch(draft.trim());
        setRevision((value) => value + 1);
      }}>
        <Input aria-label="Cari lead" placeholder="Cari nama perusahaan, PIC atau lead..." value={draft} onChange={(event) => setDraft(event.target.value)} className="min-w-0 flex-1" />
        <Button type="submit" variant="outline">Cari Lead</Button>
      </form>
      {loading ? <p role="status" className="text-sm text-muted-foreground">Memuat lead...</p> : current.error ? (
        <div role="alert" className="space-y-2">
          <p className="text-sm text-destructive">{current.error}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => { setSelectedId(""); setRevision((v) => v + 1); }}>Coba lagi</Button>
        </div>
      ) : (
        <>
          <Select value={selected?.id ?? ""} onValueChange={setSelectedId} disabled={current.rows.length === 0}>
            <SelectTrigger aria-label="Pilih lead quotation" className="w-full min-w-0 max-w-full"><SelectValue placeholder={current.rows.length ? "Pilih lead" : "Lead tidak ditemukan"} /></SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">
              {current.rows.map((lead) => <SelectItem key={lead.id} value={lead.id}>{lead.leadCode} — {lead.company} ({lead.pic})</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => goTo(page - 1)}>Previous</Button>
            <span className="text-xs text-muted-foreground">Halaman {page} / {current.totalPages}</span>
            <Button type="button" size="sm" variant="outline" disabled={page >= current.totalPages} onClick={() => goTo(page + 1)}>Next</Button>
          </div>
          {selected && (
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/20 p-3">
              <div className="min-w-0 flex-1 break-words">
                <p className="text-sm font-medium">{selected.company}</p>
                <p className="text-xs text-muted-foreground">{selected.leadCode} · {selected.pic}</p>
              </div>
              <div className="flex flex-wrap gap-2">{canCreatePriced && <Button asChild><Link href={`/internal/quotations/new?leadId=${encodeURIComponent(selected.id)}`}>Buat Quotation Paket</Link></Button>}<CreateQuotationModal key={selected.id} leadId={selected.id} onSuccess={onSuccess} /></div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
