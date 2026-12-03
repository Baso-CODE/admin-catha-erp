import type { DocumentModel } from "./document-model";
import { documentMarkup } from "./document-html";
import { DOCUMENT_CSS } from "./document-styles";

export function QuotationDocument({ model }: { model: DocumentModel }) {
  return <><style>{DOCUMENT_CSS}</style>{/* Generated markup: all snapshot text is escaped in documentMarkup. */}<div dangerouslySetInnerHTML={{ __html: documentMarkup(model) }} /></>;
}
