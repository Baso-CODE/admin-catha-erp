import {apiClient} from '@/lib/api';
export interface TimeEntry {id:string;taskId:string;startedAt:string;endedAt:string;minutes:number;note:string;revision:number;voidedAt:string|null;voidReason:string|null;createdAt:string;updatedAt:string;task:{title:string;taskCode:string;project:{name:string}}}
export interface TimeSheet {rows:TimeEntry[];daily:Record<string,number>;totalMinutes:number;canWrite:boolean;from:string;to:string}
export interface TimeFields {startedAt:string;endedAt:string;note:string}
const path=(taskId:string)=>`/tasks/${encodeURIComponent(taskId)}/time-entries`;
export const taskTimeEntryService={
 list(taskId:string|undefined,from:string,to:string,signal?:AbortSignal){return apiClient<{success:boolean;data:TimeSheet}>(`${taskId?path(taskId):'/tasks/my-timesheet'}?${new URLSearchParams({from,to})}`,{signal,cache:'no-store'});},
 create(taskId:string,id:string,fields:TimeFields){return apiClient<{success:boolean;data:TimeEntry}>(path(taskId),{method:'POST',body:{id,...fields}});},
 edit(taskId:string,entryId:string,revision:number,fields:TimeFields){return apiClient<{success:boolean;data:TimeEntry}>(`${path(taskId)}/${encodeURIComponent(entryId)}`,{method:'PATCH',body:{action:'edit',expectedRevision:revision,...fields}});},
 voidEntry(taskId:string,entryId:string,revision:number,reason:string){return apiClient<{success:boolean;data:TimeEntry}>(`${path(taskId)}/${encodeURIComponent(entryId)}`,{method:'PATCH',body:{action:'void',expectedRevision:revision,reason}});}
};
export function wibInput(iso:string|Date){return new Date(new Date(iso).getTime()+7*3600000).toISOString().slice(0,16);}
export function utcInput(value:string){if(!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('Isi tanggal dan jam WIB.');const d=new Date(value+':00+07:00');if(!Number.isFinite(d.getTime())||wibInput(d)!==value)throw Error('Waktu tidak valid.');return d.toISOString();}
export const formatMinutes=(minutes:number)=>`${Math.floor(minutes/60)}j ${minutes%60}m`;

export interface ActiveTimer {id:string;startedAt:string;deadline:string;task:{id:string;title:string;taskCode:string}|null;canStop:boolean}
export interface TimerState {timer:ActiveTimer|null;serverNow:string}
export interface TeamTimeEntry extends Omit<TimeEntry,'task'> {userId:string;user:{name:string};task:{title:string;taskCode:string;project:{id:string;name:string}}}
export interface TeamTimesheet {rows:TeamTimeEntry[];daily:Record<string,number>;totalMinutes:number;from:string;to:string;scope:'ALL'|'SCOPED';analytics:{tasks:{taskId:string;title:string;taskCode:string;projectId:string;estimate:number|null;lifetimeActual:number}[];capacity:{userId:string;actual:number;capacityMinutes:number|null;utilization:number|null}[];weekdays:number}}
export const taskTimerService={
 get(signal?:AbortSignal){return apiClient<{success:boolean;data:TimerState}>('/tasks/time-timer',{signal,cache:'no-store'});},
 start(id:string,taskId:string){return apiClient<{success:boolean;data:{id:string}}>('/tasks/time-timer/start',{method:'POST',body:{id,taskId}});},
 stop(id:string,note:string){return apiClient<{success:boolean;data:{id:string}}>('/tasks/time-timer/stop',{method:'POST',body:{id,note}});},
 cancel(id:string){return apiClient<{success:boolean;data:{id:string}}>('/tasks/time-timer/cancel',{method:'POST',body:{id}});},
 team(from:string,to:string,signal?:AbortSignal){return apiClient<{success:boolean;data:TeamTimesheet}>(`/tasks/team-timesheet?${new URLSearchParams({from,to})}`,{signal,cache:'no-store'});}
};

export interface TimesheetWeek {userId:string;weekStart:string;status:'PENDING'|'APPROVED'|'REVISION_REQUIRED';revision:number;totalMinutes:number;entryCount:number;submittedAt:string;decidedAt:string|null;decidedById:string|null;feedback:string|null;user?:{name:string}}
export interface WeekDetail {row:TimesheetWeek|null;rows:Pick<TimeEntry,'id'|'taskId'|'startedAt'|'endedAt'|'minutes'|'note'|'revision'|'voidedAt'|'voidReason'|'task'>[];complete:boolean;totalMinutes:number;entryCount:number;canSubmit?:boolean;canDecide?:boolean}
const weekPath='/tasks/timesheet-weeks';
export const timesheetApprovalService={list(week:string,mode:'mine'|'manager',signal?:AbortSignal){return apiClient<{data:{weeks:TimesheetWeek[];own:WeekDetail|null}}>(`${weekPath}?${new URLSearchParams({week,mode})}`,{signal,cache:'no-store'});},detail(week:string,userId:string,signal?:AbortSignal){return apiClient<{data:WeekDetail}>(`${weekPath}/${encodeURIComponent(week)}/${encodeURIComponent(userId)}`,{signal,cache:'no-store'});},submit(week:string,expectedRevision:number){return apiClient<{data:TimesheetWeek}>(`${weekPath}/${encodeURIComponent(week)}/submit`,{method:'POST',body:{expectedRevision}});},decide(week:string,userId:string,expectedRevision:number,action:'approve'|'revision',feedback:string){return apiClient<{data:{status:string;revision:number}}>(`${weekPath}/${encodeURIComponent(week)}/${encodeURIComponent(userId)}`,{method:'PATCH',body:{expectedRevision,action,feedback}});}};
