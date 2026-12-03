import { apiClient } from "@/lib/api";
export type CompanyIdentity = {name:string;address:string;email:string;phone:string;logoDataUrl:string};
export type Signatory = {userId:string;name:string;title:string;signatureDataUrl:string};
export type IdentitySnapshot = {schemaVersion:1;version:string;company:CompanyIdentity;issuedAt:string|null;issuedById:string|null;signatory:Signatory|null};
export type DocumentIdentity = {kind:"DRAFT"|"ISSUED"|"LEGACY"|"UNCONFIGURED";quotationUpdatedAt:string;version:string;snapshot:IdentitySnapshot|null;canSign:boolean;signatoryName:string|null;signatoryTitle:string|null};
type Settings = CompanyIdentity & {version:string;signatoryId:string|null;signatoryTitle:string|null;hasSignature:boolean};
export type IdentitySettings = {settings:Settings|null;owner:boolean;selfId:string;canUpload:boolean;selected:{id:string;name:string}|null;candidates:{id:string;name:string}[]};
export type SettingsInput = Omit<CompanyIdentity,"logoDataUrl"> & {expectedVersion:string|null;logoDataUrl:string|null;signatoryId:string|null;signatoryTitle:string};
type Response<T> = {success:boolean;data:T;message?:string};
export const quotationIdentityService = {
  settings(search="") {return apiClient<Response<IdentitySettings>>(`/quotations/identity/settings?search=${encodeURIComponent(search)}`);},
  save(input:SettingsInput) {return apiClient<Response<Settings>>("/quotations/identity/settings",{method:"PUT",body:input});},
  signature(expectedVersion:string,signatureDataUrl:string|null) {return apiClient<Response<Settings>>("/quotations/identity/signature",{method:"PUT",body:{expectedVersion,signatureDataUrl}});},
  document(id:string) {return apiClient<Response<DocumentIdentity>>(`/quotations/${encodeURIComponent(id)}/document-identity`,{cache:"no-store"});},
  issue(id:string,expectedUpdatedAt:string,identityVersion:string,sign:boolean) {return apiClient<Response<unknown>>(`/quotations/${encodeURIComponent(id)}/issue`,{method:"POST",body:{expectedUpdatedAt,identityVersion,sign}});}
};
