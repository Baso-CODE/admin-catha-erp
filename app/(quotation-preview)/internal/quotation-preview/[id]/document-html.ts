import { COMPANY } from "./document-model";
import { validPng, type IdentityDocumentModel } from "./identity-model";
import { DOCUMENT_CSS } from "./document-styles";

// Every dynamic value is escaped; no user-authored HTML, CSS, URLs or scripts.
export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
export function pdfFilename(number: string): string {
  return `${number.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 100) || "Quotation"}.pdf`;
}
export function documentMarkup(model: IdentityDocumentModel, logo = COMPANY.logo as string): string {
  const e = escapeHtml;
  const snapshot = model.identity?.snapshot;
  const company = snapshot?.company ?? {name:COMPANY.name,address:COMPANY.address.join("\n"),email:COMPANY.email,phone:COMPANY.phone,logoDataUrl:null};
  if (snapshot && !validPng(company.logoDataUrl)) throw new Error("Invalid company logo.");
  const logoSource = snapshot?.company.logoDataUrl ?? logo;
  const signer = snapshot?.signatory;
  if (signer && (!validPng(signer.signatureDataUrl) || model.identity?.kind !== "ISSUED")) throw new Error("Invalid signature snapshot.");
  const terminal = ["REJECTED", "EXPIRED", "WITHDRAWN"].includes(model.status);
  const info = (label: string, value: string | null | undefined) => `<dt>${e(label)}</dt><dd>${e(value || "—")}</dd>`;
  const rows = model.rows.map(p => `<tr${p.lines.length <= 8 && p.name.length + p.lines.reduce((sum, s) => sum + s.name.length, 0) <= 900 ? ' class="cq-keep-row"' : ""}><td class="cq-center">${p.number}</td><td><strong>${e(p.name)}</strong>${model.selectedId === p.id ? '<span class="cq-selected"> (Approved package)</span>' : ""}<ul class="cq-services">${p.lines.map(s => `<li>${e(s.name)}</li>`).join("")}</ul></td><td class="cq-center">${p.quantity}</td><td class="cq-money">${e(p.unitPrice)}</td><td class="cq-money">${e(p.total)}</td></tr>`).join("");
  return `<article class="cq-paper" aria-label="Quotation ${e(model.number)}">
  <header class="cq-header"><img class="cq-logo" src="${e(logoSource)}" alt="${e(company.name)} logo" width="555" height="154"/><address class="cq-company"><strong>${e(company.name)}</strong>${company.address.split(/\r?\n/).map(line => `<span>${e(line)}</span>`).join("")}<span>Phone: ${e(company.phone)}</span></address><h1 class="cq-heading">QUOTATION</h1></header>
  ${model.status === "DRAFT" || terminal ? `<p class="cq-state">${model.status === "DRAFT" ? "DRAFT — NOT YET SENT" : e(model.status) + " — NOT APPROVED"}</p>` : ""}
  <section class="cq-details" aria-label="Quotation and client information"><dl class="cq-metadata">${info("Email", company.email)}${info("Quotation Date", model.date)}${info("Quotation No", model.number)}${info("Currency", model.currency)}</dl><div class="cq-client"><h2>Client's Detail</h2><dl class="cq-metadata">${info("Name", model.client.name)}${info("Business Name", model.client.businessName)}${info("Address", model.client.address)}</dl></div></section>
  <section class="cq-packages" aria-label="Package pricing"><table class="cq-table"><colgroup><col style="width:7%"/><col style="width:48%"/><col style="width:8%"/><col style="width:18.5%"/><col style="width:18.5%"/></colgroup><thead><tr>${["No", "Package", "Qty", "Unit Price", "Total"].map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody>${model.offeredTotal !== null ? `<tfoot><tr><th colspan="4" scope="row" class="cq-totalLabel">Quotation Total</th><td class="cq-money"><strong>${e(model.offeredTotal)}</strong></td></tr></tfoot>` : ""}</table>
  ${model.mode === "ALTERNATIVE" ? `<p class="cq-pricingNote">${model.approvedAmount ? "Alternative packages. Only the approved package is included in the accepted quotation value." : terminal ? "Alternative packages — no package approved. Prices are not cumulative." : "Alternative packages — please select one package. Prices are not cumulative."}</p>` : ""}
  ${model.approvedAmount !== null ? `<p class="cq-approved">Approved amount: <strong>${e(model.approvedAmount)}</strong></p>` : ""}</section>
  ${model.paymentTerms || model.notes ? `<section class="cq-notes"><h2>Notes:</h2><div>${model.paymentTerms ? `<div><h3>Payment Terms</h3><p>${e(model.paymentTerms)}</p></div>` : ""}${model.notes ? `<div><h3>Additional Notes</h3><p>${e(model.notes)}</p></div>` : ""}</div></section>` : ""}
  ${model.identity?.kind === "LEGACY" ? '<p class="cq-pricingNote">Historical identity snapshot not recorded.</p>' : model.identity?.kind === "UNCONFIGURED" ? '<p class="cq-pricingNote">Draft — company identity not yet configured.</p>' : ""}
  <section class="cq-signature"><p>Best Regards,</p>${signer ? `<div class="cq-signatureSpace"><img class="cq-signatureImage" src="${e(signer.signatureDataUrl)}" alt="Signature of ${e(signer.name)}"/></div><p class="cq-signatureLine">${e(signer.name)}</p><p>${e(signer.title)}</p><p>${e(company.name)}</p>` : `<div class="cq-signatureSpace" aria-label="Unsigned signature area"></div><p class="cq-signatureLine">${e(company.name)}</p><p class="cq-unsigned">Unsigned</p>`}</section></article>`;
}
export function standaloneDocumentHtml(model: IdentityDocumentModel, logoDataUrl: string): string {
  // This parameter is supplied only by the server, from a fixed local PNG file.
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(logoDataUrl)) throw new Error("Invalid local logo asset.");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'none'; base-uri 'none'; form-action 'none'"><title>${escapeHtml(model.number)}</title><style>html,body{margin:0;padding:0;background:#fff;color:#222} ${DOCUMENT_CSS}</style></head><body>${documentMarkup(model, logoDataUrl)}</body></html>`;
}
