import { isDateInCalendarMonth, validCalendarMonth } from "./calendar-contract";

export function validPublicationDate(value: unknown): value is string {
  return typeof value === "string" && validCalendarMonth(value.slice(0,7)) && isDateInCalendarMonth(value,value.slice(0,7));
}
export function unscheduledQuery<T extends {calendarMonth?:string;calendarUnscheduled?:string;calendarSummary?:string;page?:number;limit?:number}>(query:T,page:number) {
  const {calendarMonth:_month,calendarUnscheduled:_queue,calendarSummary:_summary,page:_page,limit:_limit,...filters}=query;
  if(!Number.isSafeInteger(page)||page<1)throw Error("Halaman antrean tidak valid.");
  return {...filters,calendarUnscheduled:"true" as const,includeCustomFields:"true" as const,page,limit:20};
}
export function isUnscheduledRow(row:{customFieldValues?:readonly {fieldId:string;value:unknown}[]},fieldId:string) {
  return Array.isArray(row.customFieldValues) && !row.customFieldValues.some(v=>v.fieldId===fieldId);
}
export function sameTaskVersion(a:string,b:string) {
  const x=Date.parse(a),y=Date.parse(b);return Number.isFinite(x)&&Number.isFinite(y)&&x===y;
}
export function publicationChange(fieldId:string,expectedUpdatedAt:string,original:unknown,draft:string) {
  if(!fieldId||!Number.isFinite(Date.parse(expectedUpdatedAt)))throw Error("Versi atau field task tidak valid.");
  if(draft!==""&&!validPublicationDate(draft))throw Error("Publication Date tidak valid.");
  const value=draft||null;
  if((original??null)===value)throw Error("Tanggal tidak berubah.");
  return {expectedUpdatedAt,values:[{fieldId,value}]};
}

// Validate the queue snapshot before presenting counts or page navigation.
export function inspectQueuePage(raw:unknown,fieldId:string,requestedPage:number){
 if(!Number.isSafeInteger(requestedPage)||requestedPage<1||!fieldId||!raw||typeof raw!=="object")throw Error("Respons antrean tidak valid.");
 const response=raw as {data?:unknown;meta?:unknown};
 if(!Array.isArray(response.data)||!response.meta||typeof response.meta!=="object")throw Error("Respons antrean tidak valid.");
 const meta=response.meta as {total?:unknown;page?:unknown;limit?:unknown;totalPages?:unknown};
 const total=meta.total;
 if(typeof total!=="number"||!Number.isSafeInteger(total)||total<0||meta.page!==requestedPage||meta.limit!==20||meta.totalPages!==(total===0?0:Math.ceil(total/20)))throw Error("Metadata antrean tidak valid.");
 const lastPage=Math.max(1,Math.ceil(total/20));
 const expected=Math.max(0,Math.min(20,total-(requestedPage-1)*20));
 const ids=new Set<string>();
 if(response.data.length!==expected)throw Error("Jumlah task antrean tidak konsisten.");
 for(const row of response.data){
  if(!row||typeof row!=="object"||typeof row.id!=="string"||!row.id||ids.has(row.id)||!Array.isArray(row.customFieldValues)||row.customFieldValues.some((v:unknown)=>!v||typeof v!=="object"||typeof (v as {fieldId?:unknown}).fieldId!=="string")||!isUnscheduledRow(row,fieldId))throw Error("Respons task antrean tidak valid.");
  ids.add(row.id);
 }
 return {lastPage,recoveryPage:requestedPage>lastPage?lastPage:null};
}
