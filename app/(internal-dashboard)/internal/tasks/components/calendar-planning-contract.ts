import { validPublicationDate } from "./calendar-scheduling-contract";
export const PLANNING_STATUSES=["TODO","IN_PROGRESS","REVIEW","BLOCKED","COMPLETED"] as const;
export type PlanningFilter={fieldId:string;op:string;value?:string|number|boolean};
export function planningFilters(raw:string|undefined):PlanningFilter[]{
 const data:unknown=JSON.parse(raw??"[]");
 if(!Array.isArray(data)||data.length>8||data.some(v=>!v||typeof v!=="object"||typeof v.fieldId!=="string"||typeof v.op!=="string"))throw Error("Custom filter tidak valid. Periksa Custom filters & sort.");
 return data as PlanningFilter[];
}
export function shortcutValue(raw:string|undefined,fieldId:string){
 const rows=planningFilters(raw).filter(f=>f.fieldId===fieldId);
 if(rows.length===0)return "";
 if(rows.length!==1||rows[0].op!=="has"||typeof rows[0].value!=="string"||!rows[0].value)return null;
 return rows[0].value;
}
export function applyPlanningShortcut(raw:string|undefined,fieldId:string,value:string){
 if(!fieldId)throw Error("Field filter tidak tersedia.");
 if(shortcutValue(raw,fieldId)===null)throw Error("Ubah filter kompleks melalui Custom filters & sort.");
 const rows=planningFilters(raw).filter(f=>f.fieldId!==fieldId);
 if(value)rows.push({fieldId,op:"has",value});
 if(rows.length>8)throw Error("Maksimal 8 custom filters.");
 return rows.length?JSON.stringify(rows):undefined;
}
export function validPlanningSummary(raw:unknown,total:number):raw is {scheduled:number;unscheduled:number;statuses:Record<typeof PLANNING_STATUSES[number],number>}{
 if(!raw||typeof raw!=="object")return false;
 const s=raw as {scheduled?:unknown;unscheduled?:unknown;statuses?:unknown};
 const count=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
 if(!count(s.scheduled)||s.scheduled!==total||!count(s.unscheduled)||!s.statuses||typeof s.statuses!=="object")return false;
 const statuses=s.statuses as Record<string,unknown>;
 return PLANNING_STATUSES.every(k=>count(statuses[k]))&&PLANNING_STATUSES.reduce((a,k)=>a+(statuses[k] as number),0)===total;
}
export function pagePlatformCounts(tasks:readonly {customFieldValues?:readonly {fieldId:string;value:unknown}[]}[],fieldId:string,options:readonly {id:string;label:string}[]){
 const counts=new Map<string,number>();let missing=0,unknown=0;
 for(const task of tasks){const value=task.customFieldValues?.find(v=>v.fieldId===fieldId)?.value;const ids=typeof value==="string"?[value]:Array.isArray(value)?[...new Set(value.filter((v):v is string=>typeof v==="string"))]:[];
  if(!ids.length){missing++;continue;}
  let hasUnknown=false;for(const id of ids){if(!options.some(o=>o.id===id)){hasUnknown=true;continue;}counts.set(id,(counts.get(id)??0)+1);}if(hasUnknown)unknown++;
 }
 return {rows:options.filter(o=>counts.has(o.id)).map(o=>({id:o.id,label:o.label,count:counts.get(o.id)!})),missing,unknown};
}
export function quickPublicationPayload(input:{title:string;projectId:string;assigneeId:string;date:string;priority:"LOW"|"MEDIUM"|"HIGH"}){
 const title=input.title.trim();if(title.length<2||title.length>200||!input.projectId||!validPublicationDate(input.date)||!["LOW","MEDIUM","HIGH"].includes(input.priority))throw Error("Lengkapi judul, project, prioritas dan tanggal publikasi yang valid.");
 return {title,projectId:input.projectId,assigneeId:input.assigneeId||undefined,priority:input.priority,status:"TODO" as const,publicationDate:input.date};
}
