"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Save, Package, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { quotationService, type QuotationItem, type QuotationServiceOption } from "@/app/services/crm/quotation.service";
import type { PricingInput, PricingMode } from "@/app/services/crm/quotation-pricing.service";
import { formatCents, packageCents, validateDraft, type PackageDraft } from "./pricing-utils";

let nextKey = 0;
function newPackage(name = "Package 1"): PackageDraft { return { key: `new-${++nextKey}`, name, quantity: "1", unitPrice: "0", masterServiceIds: [] }; }
type Choice = { id: string; name: string; code: string; category: string; retained: boolean };
function getChoices(options: QuotationServiceOption[], quote?: QuotationItem): Choice[] {
  const map = new Map<string, Choice>(options.map(s => [s.id, { id: s.id, name: s.name, code: s.code, category: s.category?.name ?? "Uncategorized", retained: false }]));
  for (const s of quote?.serviceItems ?? []) {
    const retained = !map.has(s.masterServiceId);
    map.set(s.masterServiceId, { id: s.masterServiceId, name: s.serviceNameSnapshot, code: s.serviceCodeSnapshot, category: s.categoryNameSnapshot ?? "Uncategorized", retained });
  }
  return [...map.values()].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}
function ServicePicker({ choices, value, onChange }: { choices: Choice[]; value: string[]; onChange: (ids: string[]) => void }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(choices.map(s => s.category))];
  const q = search.trim().toLowerCase();
  const visible = choices.filter(s => (!category || s.category === category) && `${s.name} ${s.code} ${s.category}`.toLowerCase().includes(q));
  return <div className="min-w-0 space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-36 flex-1"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" aria-hidden="true"/><Input aria-label="Cari layanan dalam paket" className="pl-9" placeholder="Cari layanan..." value={search} onChange={e => setSearch(e.target.value)}/></div>
      <select aria-label="Filter kategori layanan" className="h-9 max-w-full rounded-md border bg-background px-2 text-sm" value={category} onChange={e => setCategory(e.target.value)}><option value="">Semua kategori</option>{categories.map(c => <option key={c}>{c}</option>)}</select>
    </div>
    <div className="flex flex-wrap gap-1.5">{value.map(id => <button type="button" key={id} className="max-w-full break-words rounded-md border bg-muted/40 px-2 py-1 text-left text-xs hover:bg-muted" title="Hapus layanan dari paket" aria-label={`Hapus layanan ${choices.find(s => s.id === id)?.name ?? id}`} onClick={() => onChange(value.filter(x => x !== id))}>{choices.find(s => s.id === id)?.name ?? id} ×</button>)}</div>
    <p className="text-xs text-muted-foreground">{value.length} layanan dipilih. Layanan dengan snapshot lama tetap memakai nama saat penawaran dibuat.</p>
    <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
      {visible.length ? visible.map(s => <label key={s.id} className="flex cursor-pointer items-start gap-2 rounded-md p-2 hover:bg-muted/50"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={value.includes(s.id)} onChange={e => onChange(e.target.checked ? [...value, s.id] : value.filter(id => id !== s.id))}/><span className="min-w-0 break-words text-sm">{s.name}<span className="block text-xs text-muted-foreground">{s.code} · {s.category}{s.retained ? " · Existing snapshot (tidak ada di katalog aktif)" : ""}</span></span></label>) : <p className="p-3 text-sm text-muted-foreground">Layanan tidak ditemukan.</p>}
    </div>
  </div>;
}
const DEFAULT_TERMS = "";
export function PricingEditor({ quote, leadId, busy, onSave, onCancel }: { quote?: QuotationItem; leadId: string; busy: boolean; onSave: (input: PricingInput) => Promise<void>; onCancel: () => void }) {
  const doc = quote?.pricingDocument;
  const [mode, setMode] = useState<PricingMode>(doc?.mode ?? "ALTERNATIVE");
  const [packages, setPackages] = useState<PackageDraft[]>(() => doc ? doc.packages.map(p => ({ key: p.id, name: p.name, quantity: String(p.quantity), unitPrice: p.unitPrice, masterServiceIds: p.services.map(s => s.masterServiceId) })) : [{ key: "initial", name: "Package 1", quantity: "1", unitPrice: String(quote?.amount ?? "0"), masterServiceIds: quote?.serviceItems?.map(s => s.masterServiceId) ?? [] }]);
  const [notes, setNotes] = useState(doc?.notes ?? "");
  const [terms, setTerms] = useState(doc?.paymentTerms ?? DEFAULT_TERMS);
  const [options, setOptions] = useState<QuotationServiceOption[] | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const submitLock = useRef(false);
  useEffect(() => {
    let active = true;
    const request = quote ? quotationService.getEditServiceOptions(quote.id) : quotationService.getCreateServiceOptions(leadId);
    request.then(r => { if (!r.success) throw new Error("Gagal memuat katalog layanan."); if (active) setOptions(r.data); }).catch(e => { if (active) setCatalogError(e instanceof Error ? e.message : "Gagal memuat katalog."); });
    return () => { active = false; };
  }, [leadId, quote, retry]);
  const choices = getChoices(options ?? [], quote);
  const totals = packages.map(packageCents);
  let validation: string | null = null;
  try { validateDraft(mode, packages, notes, terms); } catch (e) { validation = e instanceof Error ? e.message : "Form tidak valid."; }
  const sum = totals.reduce<number>((a, n) => a + (n ?? 0), 0);
  function update(key: string, patch: Partial<PackageDraft>) { setPackages(old => old.map(p => p.key === key ? { ...p, ...patch } : p)); }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (submitLock.current || busy || !options || catalogError) return;
    try {
      const input = validateDraft(mode, packages, notes, terms);
      submitLock.current = true; setError(null); await onSave(input);
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal menyimpan quotation."); }
    finally { submitLock.current = false; }
  }
  return <form noValidate onSubmit={submit} className="min-w-0 space-y-5">
    {quote && !doc && <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Konversi Draft legacy mengganti nominal dan daftar layanan dengan pricing yang baru. Periksa seluruh paket sebelum menyimpan.</p>}
    <fieldset disabled={busy} className="min-w-0 space-y-5 disabled:opacity-70">
      <section className="space-y-3 rounded-lg border bg-card p-4 sm:p-5"><h2 className="font-semibold">Pricing model</h2><div className="grid gap-2 sm:grid-cols-2">{([ ["ALTERNATIVE", "Alternative Packages", "Client memilih satu paket."], ["COMBINED", "Combined Items", "Seluruh paket dijumlahkan; layanan tidak boleh tumpang tindih."] ] as const).map(([v,title,description]) => <label key={v} className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 ${mode === v ? "border-primary" : ""}`}><input type="radio" name="pricing-mode" className="mt-1 size-4 accent-primary" checked={mode === v} onChange={() => setMode(v)}/><span><span className="block text-sm font-medium">{title}</span><span className="text-xs text-muted-foreground">{description}</span></span></label>)}</div><p className="text-xs text-muted-foreground">Currency: IDR · Tanggal quotation otomatis berdasarkan waktu pembuatan.</p></section>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Packages <span className="text-sm font-normal text-muted-foreground">({packages.length}/20)</span></h2><Button type="button" variant="outline" disabled={packages.length >= 20} onClick={() => setPackages(old => [...old, newPackage(`Package ${old.length + 1}`)])}><Plus className="size-4"/>Add Package</Button></div>
      {!options && !catalogError && <p role="status" className="text-sm text-muted-foreground">Memuat katalog layanan...</p>}
      {catalogError && <div role="alert" className="rounded-md border p-3 text-sm text-destructive">{catalogError}<Button type="button" variant="outline" size="sm" className="ml-2" onClick={() => {setCatalogError(null); setOptions(null); setRetry(n => n + 1);}}>Coba lagi</Button></div>}
      {packages.map((p, i) => <section key={p.key} className="min-w-0 space-y-4 rounded-lg border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3"><h3 className="flex items-center gap-2 text-sm font-semibold"><Package className="size-4"/>Package {i+1}</h3><Button type="button" variant="ghost" size="icon" disabled={packages.length === 1} aria-label={`Hapus paket ${i+1}`} onClick={() => setPackages(old => old.filter(x => x.key !== p.key))}><Trash2 className="size-4 text-destructive"/></Button></div>
        <div className="space-y-2"><Label htmlFor={`name-${p.key}`}>Nama paket</Label><Input id={`name-${p.key}`} maxLength={200} value={p.name} onChange={e => update(p.key, {name:e.target.value})}/></div>
        <div className="space-y-2"><p className="text-sm font-medium">Layanan dalam paket</p>{options && <ServicePicker choices={choices} value={p.masterServiceIds} onChange={masterServiceIds => update(p.key, {masterServiceIds})}/>}</div>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor={`qty-${p.key}`}>Quantity</Label><Input id={`qty-${p.key}`} inputMode="numeric" value={p.quantity} onChange={e => update(p.key, {quantity:e.target.value})}/></div><div className="space-y-2"><Label htmlFor={`price-${p.key}`}>Unit Price (IDR)</Label><Input id={`price-${p.key}`} inputMode="decimal" placeholder="8000000.00" value={p.unitPrice} onChange={e => update(p.key, {unitPrice:e.target.value})}/><p className="text-xs text-muted-foreground">Gunakan titik untuk desimal, tanpa pemisah ribuan.</p></div></div>
        <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-sm"><span className="text-muted-foreground">Package Total</span><strong className="tabular-nums">{totals[i] === null ? "Nominal tidak valid" : formatCents(totals[i]!)}</strong></div>
      </section>)}
      <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-5"><div className="space-y-2"><Label htmlFor="payment-terms">Payment Terms</Label><Textarea id="payment-terms" rows={6} maxLength={5000} value={terms} onChange={e => setTerms(e.target.value)}/></div><div className="space-y-2"><Label htmlFor="quotation-notes">Additional Notes</Label><Textarea id="quotation-notes" rows={4} maxLength={5000} value={notes} onChange={e => setNotes(e.target.value)}/></div><p className="text-xs text-muted-foreground">Terms belum diisi otomatis agar tidak menetapkan kewajiban pembayaran tanpa persetujuan.</p></section>
    </fieldset>
    <section className="space-y-2 rounded-lg border bg-muted/20 p-4"><p className="text-xs text-muted-foreground">{mode === "COMBINED" ? "Combined Total (preview)" : "Quotation Value"}</p><p className="text-xl font-semibold">{mode === "ALTERNATIVE" ? "Awaiting Package Selection" : validation ? "Periksa paket" : formatCents(sum)}</p><p className="text-xs text-muted-foreground">Nominal final dihitung dan divalidasi ulang oleh server.</p></section>
    {validation && <p className="text-xs text-muted-foreground">{validation}</p>}{error && <p role="alert" className="rounded-md border p-3 text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Batal</Button><Button type="submit" disabled={busy || !options || Boolean(catalogError) || Boolean(validation)}><Save className="size-4"/>{busy ? "Menyimpan..." : "Simpan Draft"}</Button></div>
  </form>;
}
