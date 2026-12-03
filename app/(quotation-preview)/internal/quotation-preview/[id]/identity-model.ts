import type { DocumentIdentity, IdentitySnapshot } from "@/app/services/crm/quotation-identity.service";
import type { DocumentModel } from "./document-model";
export type IdentityDocumentModel = DocumentModel & {identity?:DocumentIdentity};
export const validPng = (v:unknown):v is string => typeof v==="string"&&v.length<=350000&&/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
const text=(v:unknown,max:number):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
export function attachIdentity(model:DocumentModel,raw:DocumentIdentity,updatedAt:string):IdentityDocumentModel {
 if(!raw||raw.quotationUpdatedAt!==updatedAt||!text(raw.version,100)||!["DRAFT","ISSUED","LEGACY","UNCONFIGURED"].includes(raw.kind))throw new Error("Versi identity tidak sesuai. Refresh preview.");
 const draft=model.status==="DRAFT";
 if(draft!==["DRAFT","UNCONFIGURED"].includes(raw.kind))throw new Error("Status identity tidak konsisten.");
 if(raw.kind==="LEGACY"||raw.kind==="UNCONFIGURED"){if(raw.snapshot!==null)throw new Error("Identity tidak valid.");return {...model,identity:raw};}
 const s=raw.snapshot as IdentitySnapshot|null;
 if(!s||s.schemaVersion!==1||!text(s.version,100)||!s.company||!text(s.company.name,120)||!text(s.company.address,600)||!text(s.company.email,254)||!text(s.company.phone,80)||!validPng(s.company.logoDataUrl))throw new Error("Company identity tidak valid.");
 if(raw.kind==="DRAFT"&&(s.signatory!==null||s.issuedAt!==null||s.issuedById!==null||s.version!==raw.version))throw new Error("Draft tidak boleh memiliki signature.");
 if(raw.kind==="ISSUED"&&(!text(s.issuedAt,60)||!Number.isFinite(Date.parse(s.issuedAt))||!text(s.issuedById,100)))throw new Error("Snapshot penerbitan tidak valid.");
 if(s.signatory&&(!text(s.signatory.name,200)||!text(s.signatory.title,100)||s.signatory.userId!==s.issuedById||!validPng(s.signatory.signatureDataUrl)))throw new Error("Signature snapshot tidak valid.");
 return {...model,identity:raw};
}
