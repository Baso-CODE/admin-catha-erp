import type { PricingDocument, PricingInput, PricingMode } from "@/app/services/crm/quotation-pricing.service";
import type { QuotationItem } from "@/app/services/crm/quotation.service";
const MAX_CENTS = 999999999999999;
export type PackageDraft = { key: string; name: string; quantity: string; unitPrice: string; masterServiceIds: string[] };
export function cents(value: string): number | null {
  if (!/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const n = Number(whole + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(n) && n <= MAX_CENTS ? n : null;
}
export function packageCents(p: Pick<PackageDraft, "quantity" | "unitPrice">): number | null {
  const qty = Number(p.quantity), price = cents(p.unitPrice);
  if (!/^\d+$/.test(p.quantity) || !Number.isInteger(qty) || qty < 1 || qty > 10000 || price === null) return null;
  const n = qty * price;
  return Number.isSafeInteger(n) && n <= MAX_CENTS ? n : null;
}
export function formatCents(n: number): string {
  return `Rp${Math.floor(n / 100).toLocaleString("id-ID")}${n % 100 ? "," + String(n % 100).padStart(2, "0") : ""}`;
}
export function formatMoney(value: string | number): string {
  const n = cents(String(value));
  return n === null ? "—" : formatCents(n);
}
export function quotationAmountLabel(q: QuotationItem): string {
  const doc = q.pricingDocument;
  if (!doc) return formatMoney(q.amount);
  if (doc.approvedAmount !== null) return formatMoney(doc.approvedAmount);
  if (doc.mode === "ALTERNATIVE") return ["DRAFT", "SENT"].includes(q.status) ? "Awaiting Package Selection" : "No package approved";
  return doc.offeredTotal === null ? "—" : formatMoney(doc.offeredTotal);
}
export function validateDraft(mode: PricingMode, packages: PackageDraft[], notes: string, paymentTerms: string): PricingInput {
  if (packages.length < 1 || packages.length > 20) throw new Error("Quotation harus memiliki 1–20 paket.");
  if (notes.length > 5000 || paymentTerms.length > 5000) throw new Error("Notes dan payment terms maksimal 5.000 karakter.");
  const seen = new Set<string>(); let total = 0;
  const result = packages.map((p, i) => {
    const name = p.name.trim();
    if (!name || name.length > 200) throw new Error(`Nama Package ${i + 1} wajib diisi (maksimal 200 karakter).`);
    const amount = packageCents(p);
    if (amount === null) throw new Error(`Quantity atau harga Package ${i + 1} tidak valid.`);
    if (!p.masterServiceIds.length || p.masterServiceIds.length > 100) throw new Error(`Pilih 1–100 layanan untuk Package ${i + 1}.`);
    if (new Set(p.masterServiceIds).size !== p.masterServiceIds.length) throw new Error("Layanan duplikat dalam paket.");
    for (const id of p.masterServiceIds) { if (mode === "COMBINED" && seen.has(id)) throw new Error("Combined Items tidak boleh berisi layanan tumpang tindih."); seen.add(id); }
    total += amount;
    return { name, quantity: Number(p.quantity), unitPrice: p.unitPrice, masterServiceIds: [...p.masterServiceIds] };
  });
  if (seen.size > 100) throw new Error("Maksimal 100 layanan unik per quotation.");
  if (mode === "COMBINED" && (!Number.isSafeInteger(total) || total > MAX_CENTS)) throw new Error("Total quotation melebihi batas nominal.");
  return { mode, currency: "IDR", notes: notes.trim(), paymentTerms: paymentTerms.trim(), packages: result };
}
export function isSupportedPricing(doc: PricingDocument): boolean { return doc.schemaVersion === 1 && doc.currency === "IDR" && ["ALTERNATIVE", "COMBINED"].includes(doc.mode) && Array.isArray(doc.packages) && doc.packages.length > 0; }
