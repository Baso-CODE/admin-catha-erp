import { normalizeDraft, type Draft, type Recurrence, type Frequency, type End } from "./recurrence-contract";
import type { Schedule, LifecycleAction } from "@/app/services/recurring-tasks.service";
export const requiredPermissions=["task.read","task.manage","task.create"];
export function canOpenRecurring(permissions:readonly string[]){return requiredPermissions.every(p=>permissions.includes(p));}
export function allowedActions(status:Schedule["status"]):LifecycleAction[]{switch(status){case "DRAFT":return ["ACTIVATE"];case "ACTIVE":return ["PAUSE"];case "PAUSED":return ["RESUME"];case "FAILED":return ["RETRY"];default:return [];}}
export function todayWib(now=new Date()){return new Date(now.getTime()+7*3600000).toISOString().slice(0,10);}
export function newDraft(now=new Date()):Draft{return {name:"",projectId:"",templateId:"",templateVersion:"",assigneeId:null,recurrence:{frequency:"WEEKLY",interval:1,anchorDate:todayWib(now),time:"08:00",timezone:"Asia/Jakarta",weekdays:[1],shortMonthPolicy:"SKIP",end:{type:"NEVER"},dueOffsetDays:0,publicationOffsetDays:null}};}
export function draftFromSchedule(row:Schedule):Draft{return {name:row.name,projectId:row.projectId??"",templateId:row.templateId??"",templateVersion:row.templateVersion,assigneeId:row.assigneeId,recurrence:{...row.recurrence,weekdays:[...row.recurrence.weekdays],end:{...row.recurrence.end}}};}
export function changeFrequency(r:Recurrence,frequency:Frequency):Recurrence{return {...r,frequency,weekdays:frequency==="WEEKLY"?(r.weekdays.length?r.weekdays:[1]):[]};}
export function changeEnd(r:Recurrence,type:End["type"]):Recurrence{return {...r,end:type==="DATE"?{type,date:r.anchorDate}:type==="COUNT"?{type,count:10}:{type}};}
export function payload(draft:Draft){return normalizeDraft(draft);}
export function formatWib(value:string|null){if(!value)return "—";const date=new Date(value);if(!Number.isFinite(date.getTime()))return "—";return new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"medium",timeStyle:"short"}).format(date)+" WIB";}
export const dayNames=["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"];
export function summary(r:Recurrence){return `Setiap ${r.interval} ${{DAILY:"hari",WEEKLY:"minggu",MONTHLY:"bulan",YEARLY:"tahun"}[r.frequency]}${r.frequency==="WEEKLY"?` · ${r.weekdays.map(d=>dayNames[d-1]).join(", ")}`:r.frequency==="MONTHLY"?` · tanggal ${r.anchorDate.slice(8)}`:r.frequency==="YEARLY"?` · ${r.anchorDate.slice(5)}`:""} · ${r.time} WIB`;}
