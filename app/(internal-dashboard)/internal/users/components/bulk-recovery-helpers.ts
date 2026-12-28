import { MAX_ROWS, normalizeEmail } from "./bulk-invitation-helpers";
const EMAIL=/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type RecoveryInvitation={email:string;kind:"INVITATION";hasAccount:boolean;id:string;revision:number;status:"PENDING"|"EXPIRED"|"ACCEPTED"|"CANCELLED";deliveryStatus:"ACCEPTED_BY_SMTP"|"UNCONFIRMED";expiresAt:string;lastIssuedAt:string;canResend:boolean;canCancel:boolean;retryAfterSeconds:number};
export type RecoveryItem=RecoveryInvitation|{email:string;kind:"NOT_FOUND"|"ACCOUNT_ONLY"|"AMBIGUOUS"};
export function exactEmails(values:string[]):string[] {
 const emails=values.map(normalizeEmail);
 if(!emails.length||emails.length>MAX_ROWS||emails.some(e=>e.length>254||!EMAIL.test(e))||new Set(emails).size!==emails.length)throw new Error("Perbaiki email dan duplikat sebelum memeriksa status.");
 return emails;
}
export function readRecovery(response:unknown,emails:string[]):RecoveryItem[] {
 if(!response||typeof response!=="object")throw new Error("Status belum diketahui.");
 const r=response as {success?:unknown;data?:{count?:unknown;items?:unknown}},data=r.data;
 if(r.success!==true||!data||data.count!==emails.length||!Array.isArray(data.items)||data.items.length!==emails.length)throw new Error("Status belum lengkap.");
 const found=new Map<string,RecoveryItem>();
 for(const item of data.items){
  if(!item||typeof item!=="object"||!emails.includes(item.email)||found.has(item.email))throw new Error("Status tidak sesuai.");
  if(["NOT_FOUND","ACCOUNT_ONLY","AMBIGUOUS"].includes(item.kind))found.set(item.email,{email:item.email,kind:item.kind});
  else{
   if(item.kind!=="INVITATION"||typeof item.hasAccount!=="boolean"||typeof item.id!=="string"||!UUID.test(item.id)||!Number.isInteger(item.revision)||item.revision<1||item.revision>2147483647||!["PENDING","EXPIRED","ACCEPTED","CANCELLED"].includes(item.status)||!["ACCEPTED_BY_SMTP","UNCONFIRMED"].includes(item.deliveryStatus)||typeof item.expiresAt!=="string"||!Number.isFinite(Date.parse(item.expiresAt))||typeof item.lastIssuedAt!=="string"||!Number.isFinite(Date.parse(item.lastIssuedAt))||typeof item.canResend!=="boolean"||typeof item.canCancel!=="boolean"||!Number.isInteger(item.retryAfterSeconds)||item.retryAfterSeconds<0)throw new Error("Status undangan tidak valid.");
   const pending=item.status==="PENDING"||item.status==="EXPIRED";
   if((item.canCancel&&(!pending||item.revision>=2147483647))||(item.canResend&&(!pending||!item.canCancel||item.hasAccount||item.retryAfterSeconds>0)))throw new Error("Aksi undangan tidak valid.");
   found.set(item.email,{email:item.email,kind:"INVITATION",hasAccount:item.hasAccount,id:item.id,revision:item.revision,status:item.status,deliveryStatus:item.deliveryStatus,expiresAt:item.expiresAt,lastIssuedAt:item.lastIssuedAt,canResend:item.canResend,canCancel:item.canCancel,retryAfterSeconds:item.retryAfterSeconds});
  }
 }
 return emails.map(email=>found.get(email)!);
}
