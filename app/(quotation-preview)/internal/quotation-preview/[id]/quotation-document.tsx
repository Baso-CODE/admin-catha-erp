import type { DocumentModel } from "./document-model";
import { COMPANY } from "./document-model";
import styles from "./quotation-document.module.css";

export function QuotationDocument({ model }: { model: DocumentModel }) {
  const terminal = ["REJECTED", "EXPIRED", "WITHDRAWN"].includes(model.status);
  return <article className={styles.paper} aria-label={`Quotation ${model.number}`}>
    <header className={styles.header}>
      {/* Local reference asset; replace with official transparent logo in Q6. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.logo} src={COMPANY.logo} alt="Catha Digital — Optimize Branding Experience" width={555} height={154} />
      <address className={styles.company}><strong>{COMPANY.name}</strong>{COMPANY.address.map(line => <span key={line}>{line}</span>)}<span>Phone: {COMPANY.phone}</span></address>
      <h1 className={styles.heading}>QUOTATION</h1>
    </header>
    {(model.status === "DRAFT" || terminal) && <p className={styles.state}>{model.status === "DRAFT" ? "DRAFT — NOT YET SENT" : model.status + " — NOT APPROVED"}</p>}
    <section className={styles.details} aria-label="Quotation and client information">
      <dl className={styles.metadata}>
        <dt>Email</dt><dd>{COMPANY.email}</dd>
        <dt>Quotation Date</dt><dd>{model.date}</dd>
        <dt>Quotation No</dt><dd>{model.number}</dd>
        <dt>Currency</dt><dd>{model.currency}</dd>
      </dl>
      <div className={styles.client}><h2>Client&apos;s Detail</h2><dl className={styles.metadata}>
        <dt>Name</dt><dd>{model.client.name || "—"}</dd>
        <dt>Business Name</dt><dd>{model.client.businessName || "—"}</dd>
        <dt>Address</dt><dd>{model.client.address || "—"}</dd>
      </dl></div>
    </section>
    <section className={styles.packages} aria-label="Package pricing">
      <table className={styles.table}><colgroup><col style={{width:"7%"}}/><col style={{width:"48%"}}/><col style={{width:"8%"}}/><col style={{width:"18.5%"}}/><col style={{width:"18.5%"}}/></colgroup>
        <thead><tr>{["No", "Package", "Qty", "Unit Price", "Total"].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{model.rows.map(p => <tr key={p.id}><td className={styles.center}>{p.number}</td><td><strong>{p.name}</strong>{model.selectedId === p.id && <span className={styles.selected}> (Approved package)</span>}<ul className={styles.services}>{p.lines.map(s=><li key={s.id}>{s.name}</li>)}</ul></td><td className={styles.center}>{p.quantity}</td><td className={styles.money}>{p.unitPrice}</td><td className={styles.money}>{p.total}</td></tr>)}</tbody>
        {model.offeredTotal !== null && <tfoot><tr><th colSpan={4} scope="row" className={styles.totalLabel}>Quotation Total</th><td className={styles.money}><strong>{model.offeredTotal}</strong></td></tr></tfoot>}
      </table>
      {model.mode === "ALTERNATIVE" && <p className={styles.pricingNote}>{model.approvedAmount ? "Alternative packages. Only the approved package is included in the accepted quotation value." : terminal ? "Alternative packages — no package approved. Prices are not cumulative." : "Alternative packages — please select one package. Prices are not cumulative."}</p>}
      {model.approvedAmount !== null && <p className={styles.approved}>Approved amount: <strong>{model.approvedAmount}</strong></p>}
    </section>
    {(model.paymentTerms || model.notes) && <section className={styles.notes}><h2>Notes:</h2><div>{model.paymentTerms && <div><h3>Payment Terms</h3><p>{model.paymentTerms}</p></div>}{model.notes && <div><h3>Additional Notes</h3><p>{model.notes}</p></div>}</div></section>}
    <section className={styles.signature}><p>Best Regards,</p><div className={styles.signatureSpace} aria-label="Unsigned signature area"/><p className={styles.signatureLine}>{COMPANY.name}</p></section>
  </article>;
}
