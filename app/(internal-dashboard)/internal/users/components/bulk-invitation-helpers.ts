export const MAX_ROWS=5;
export const MAX_PASTE=4096;
const EMAIL=/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type DraftRow={id:number;email:string;position:string;roleIds:string[]};
export type RoleOption={id:string;code:string;name:string;isActive?:boolean};
export type BulkInput={email:string;roleIds:string[]};
const blocked=new Set(["OWNER","ADMIN","CLIENT"]);
export const normalizeEmail=(value:string)=>value.trim().toLowerCase();
export function eligibleRoles(roles:RoleOption[]) {
 return roles.filter(r=>r.isActive!==false&&!blocked.has(r.code)&&UUID.test(r.id));
}
export function parsePaste(value:string):DraftRow[] {
 if(value.length>MAX_PASTE)throw new Error("Input terlalu panjang (maksimal 4.096 karakter).");
 const lines=value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 if(lines.length<1||lines.length>MAX_ROWS)throw new Error("Masukkan 1–5 penerima, satu email per baris.");
 return lines.map((line,id)=>{
  const [email,...position]=line.split(/\s+/);
  return {id,email:normalizeEmail(email),position:position.join(" "),roleIds:[]};
 });
}
export function validateDraft(rows:DraftRow[],roles:RoleOption[]):string[][] {
 const allowed=new Set(eligibleRoles(roles).map(r=>r.id));
 const counts=new Map<string,number>();
 for(const row of rows){const email=normalizeEmail(row.email);counts.set(email,(counts.get(email)??0)+1);}
 return rows.map(row=>{
  const errors:string[]=[];const email=normalizeEmail(row.email);
  if(email.length>254||!EMAIL.test(email))errors.push("Email tidak valid.");
  if((counts.get(email)??0)>1)errors.push("Email duplikat dalam batch.");
  if(!row.roleIds.length)errors.push("Pilih role akses.");
  else if(row.roleIds.length>30||new Set(row.roleIds).size!==row.roleIds.length||row.roleIds.some(id=>!allowed.has(id)))errors.push("Role tidak tersedia atau tidak valid.");
  return errors;
 });
}
export function prepareBatch(rows:DraftRow[],roles:RoleOption[]):BulkInput[] {
 if(rows.length<1||rows.length>MAX_ROWS||validateDraft(rows,roles).some(e=>e.length))throw new Error("Perbaiki seluruh baris sebelum mengirim.");
 return rows.map(row=>({email:normalizeEmail(row.email),roleIds:[...row.roleIds]}));
}
export type ResultStatus="CREATED"|"INVALID"|"DUPLICATE_IN_BATCH"|"EXISTING_ACCOUNT"|"EXISTING_INVITATION"|"FORBIDDEN_ROLE"|"DELIVERY_UNAVAILABLE"|"UNKNOWN"|"NOT_PROCESSED";
export type BulkResult={index:number;email?:string;status:ResultStatus;id?:string;revision?:number;deliveryStatus?:"ACCEPTED_BY_SMTP"|"UNCONFIRMED"};
const statuses=new Set<ResultStatus>(["CREATED","INVALID","DUPLICATE_IN_BATCH","EXISTING_ACCOUNT","EXISTING_INVITATION","FORBIDDEN_ROLE","DELIVERY_UNAVAILABLE","UNKNOWN","NOT_PROCESSED"]);
export function unknownResults(batch:BulkInput[]):BulkResult[] {return batch.map((row,index)=>({index,email:row.email,status:"UNKNOWN"}));}
// Never trust a partial/mismatched response as successful. Keep a stable request snapshot.
export function readResults(response:unknown,batch:BulkInput[]):BulkResult[] {
 if(!response||typeof response!=="object")throw new Error("Hasil batch belum diketahui.");
 const root=response as {success?:unknown;data?:{count?:unknown;items?:unknown}};
 const data=root.data;
 if(root.success!==true||!data||data.count!==batch.length||!Array.isArray(data.items)||data.items.length!==batch.length)throw new Error("Hasil batch belum diketahui.");
 const seen=new Set<number>();
 const validated:BulkResult[]=[];
 for(const item of data.items){
  if(!item||typeof item!=="object"||!Number.isInteger(item.index)||item.index<0||item.index>=batch.length||seen.has(item.index)||!statuses.has(item.status)||item.email!==batch[item.index].email)throw new Error("Hasil batch tidak sesuai.");
  if(item.status==="CREATED"&&(typeof item.id!=="string"||!UUID.test(item.id)||!Number.isInteger(item.revision)||item.revision<1||!["ACCEPTED_BY_SMTP","UNCONFIRMED"].includes(item.deliveryStatus)))throw new Error("Hasil undangan tidak lengkap.");
  seen.add(item.index);validated.push({index:item.index,email:item.email,status:item.status,...(item.status==="CREATED"?{id:item.id,revision:item.revision,deliveryStatus:item.deliveryStatus}:{})});
 }
 return validated.sort((a,b)=>a.index-b.index);
}
