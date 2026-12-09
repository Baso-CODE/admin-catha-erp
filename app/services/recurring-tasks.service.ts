import { apiClient } from "@/lib/api";
import type { Draft, Recurrence } from "@/app/(internal-dashboard)/internal/tasks/recurring/recurrence-contract";
import type { PlannedOccurrence, OccurrencePage } from "@/app/(internal-dashboard)/internal/tasks/recurring/recurrence-engine";
export type ScheduleStatus = "DRAFT" | "ACTIVE" | "PAUSED" | "FAILED" | "COMPLETED" | "ARCHIVED";
export type LifecycleAction = "ACTIVATE" | "PAUSE" | "RESUME" | "RETRY";
export type Schedule = Omit<Draft,"projectId"|"templateId"> & { id:string; ownerId:string; projectId:string|null; templateId:string|null; recurrence:Recurrence; status:ScheduleStatus; version:number; nextRunAt:string|null; nextAttemptAt:string|null; activatedAt:string|null; attempts:number; lastFailure:string|null; archivedAt:string|null; createdAt:string; updatedAt:string; pinnedAssigneeId:string|null };
export type Page<T> = { rows:T[]; total:number; page:number; limit:number };
export type HistoryItem = { id:string; scheduledFor:string; taskId:string|null; createdAt:string; task?: {id:string;taskCode:string;title:string}|null };
export type Preview = { scheduleId:string; version:number; mode:"PREVIEW_ONLY"; asOf:string; upcoming:OccurrencePage; due:{ windowFrom:string;windowTo:string;recordedCount:number;unrecorded:PlannedOccurrence[];hasMore:boolean } };
const base = "/tasks/recurring-schedules";
type Response<T> = { success:boolean; data:T };
async function call<T>(path:string, method="GET", body?:unknown):Promise<T>{
 const response=await apiClient<Response<T>>(path,{method,cache:"no-store",...(body===undefined?{}:{body})});
 if(response.success!==true||response.data===undefined)throw Error("Respons Recurring Tasks tidak valid.");
 return response.data;
}
const item=(id:string)=>`${base}/${encodeURIComponent(id)}`;
export const recurringTaskService={
 list:(page=1,archived=false)=>call<Page<Schedule>>(`${base}?page=${page}&limit=20&archived=${archived}`),
 get:(id:string)=>call<Schedule>(item(id)),
 create:(draft:Draft)=>call<Schedule>(base,"POST",draft),
 edit:(id:string,expectedVersion:number,draft:Draft)=>call<Schedule>(item(id),"PUT",{expectedVersion,draft}),
 state:(id:string,expectedVersion:number,action:LifecycleAction)=>call<Schedule>(`${item(id)}/state`,"POST",{action,expectedVersion}),
 archive:(id:string,expectedVersion:number)=>call<Schedule>(`${item(id)}/archive`,"POST",{expectedVersion}),
 preview:(id:string)=>call<Preview>(`${item(id)}/preview?limit=10&lookbackDays=7`),
 history:(id:string,page=1)=>call<Page<HistoryItem>>(`${item(id)}/history?page=${page}&limit=20`),
};
