import type { QuotationItem } from "@/app/services/crm/quotation.service";

export const COMPANY = {
  name: "Catha Digital",
  address: ["Jl. Modern Tengah IV No. 54A", "Gunung Anyar Tambak, Gunung Anyar", "Surabaya, Jawa Timur, Indonesia - 60294"],
  phone: "+62 823 3843 5037",
  email: "digitalcatha@gmail.com",
  logo: "/quotation/catha-logo.png",
} as const;

const MAX_CENTS = 999999999999999;
function invalid(): never { throw new Error("Pricing document tidak lengkap atau tidak konsisten. Preview tidak dapat dibuat."); }
function moneyCents(value: unknown): number {
  if (typeof value !== "string" || !/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(value)) return invalid();
  const [whole, fraction = ""] = value.split(".");
  const n = Number(whole + (fraction + "00").slice(0, 2));
  if (!Number.isSafeInteger(n) || n > MAX_CENTS) return invalid();
  return n;
}
export function documentMoney(value: string): string {
  const n = moneyCents(value);
  return `Rp${Math.floor(n / 100).toLocaleString("en-US")}${n % 100 ? "." + ("0" + String(n % 100)).slice(-2) : ""}`;
}
export function documentDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return invalid();
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Jakarta" }).format(date);
}
export function buildDocument(quote: QuotationItem) {
  const doc = quote.pricingDocument;
  if (!doc) throw new Error("Quotation legacy belum memiliki data harga per paket. Konfigurasikan package pada Draft terlebih dahulu.");
  if (doc.schemaVersion !== 1 || doc.currency !== "IDR" || !["ALTERNATIVE", "COMBINED"].includes(doc.mode) || !Array.isArray(doc.packages) || doc.packages.length < 1 || doc.packages.length > 20) return invalid();
  if (!["DRAFT", "SENT", "APPROVED", "REJECTED", "EXPIRED", "WITHDRAWN"].includes(quote.status)) return invalid();
  if (typeof quote.quotationNo !== "string" || !quote.quotationNo || typeof quote.version !== "string") return invalid();
  const client = doc.clientSnapshot;
  if (!client || typeof client.name !== "string" || typeof client.businessName !== "string" || (client.address !== null && typeof client.address !== "string") || typeof doc.notes !== "string" || typeof doc.paymentTerms !== "string") return invalid();
  const ids = new Set<string>();
  const services = new Set<string>();
  let combined = 0;
  const rows = doc.packages.map((p, index) => {
    if (!p || typeof p.id !== "string" || !p.id || ids.has(p.id) || typeof p.name !== "string" || !p.name.trim() || !Number.isInteger(p.quantity) || p.quantity < 1 || p.quantity > 10000 || !Array.isArray(p.services) || !p.services.length) return invalid();
    ids.add(p.id);
    const unit = moneyCents(p.unitPrice), total = moneyCents(p.total);
    if (!Number.isSafeInteger(unit * p.quantity) || unit * p.quantity !== total) return invalid();
    if (doc.mode === "COMBINED") { combined += total; if (!Number.isSafeInteger(combined) || combined > MAX_CENTS) return invalid(); }
    const seen = new Set<string>();
    const lines = p.services.map(s => {
      if (!s || typeof s.masterServiceId !== "string" || !s.masterServiceId || typeof s.serviceNameSnapshot !== "string" || !s.serviceNameSnapshot.trim() || seen.has(s.masterServiceId) || (doc.mode === "COMBINED" && services.has(s.masterServiceId))) return invalid();
      seen.add(s.masterServiceId); services.add(s.masterServiceId);
      return { id: s.masterServiceId, name: s.serviceNameSnapshot };
    });
    return { id: p.id, number: index + 1, name: p.name, quantity: p.quantity, unitPrice: documentMoney(p.unitPrice), total: documentMoney(p.total), lines, rawTotal: total };
  });
  if (doc.mode === "COMBINED" ? moneyCents(doc.offeredTotal) !== combined : doc.offeredTotal !== null) return invalid();
  const approved = quote.status === "APPROVED";
  const selected = rows.find(p => p.id === doc.selectedPackageId);
  if (approved) {
    const expected = doc.mode === "COMBINED" ? combined : selected?.rawTotal;
    if (expected === undefined || moneyCents(doc.approvedAmount) !== expected || moneyCents(String(quote.amount)) !== expected || !doc.approvedAt || !doc.approvedById || (doc.mode === "COMBINED" && doc.selectedPackageId !== null)) return invalid();
  } else if (doc.approvedAmount !== null || doc.selectedPackageId !== null || doc.approvedAt !== null || doc.approvedById !== null || moneyCents(String(quote.amount)) !== (doc.mode === "COMBINED" ? combined : 0)) return invalid();
  return { number: quote.quotationNo, version: quote.version, date: documentDate(quote.createdAt), status: quote.status, client, mode: doc.mode, currency: doc.currency, rows, notes: doc.notes, paymentTerms: doc.paymentTerms,
    offeredTotal: doc.mode === "COMBINED" ? documentMoney(doc.offeredTotal!) : null,
    approvedAmount: approved ? documentMoney(doc.approvedAmount!) : null,
    selectedId: approved ? doc.selectedPackageId : null };
}
export type DocumentModel = ReturnType<typeof buildDocument>;
