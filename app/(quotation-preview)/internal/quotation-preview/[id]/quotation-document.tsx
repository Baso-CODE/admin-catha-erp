import type { IdentityDocumentModel } from "./identity-model";
import { documentMarkup } from "./document-html";
import { DOCUMENT_CSS } from "./document-styles";

export function QuotationDocument({ model }: { model: IdentityDocumentModel }) {
  return <><style>{DOCUMENT_CSS}</style>{/* Generated markup: all snapshot text is escaped in documentMarkup. */}<div dangerouslySetInnerHTML={{ __html: documentMarkup(model) }} /></>;
}
