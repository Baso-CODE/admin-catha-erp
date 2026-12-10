import {apiClient} from '@/lib/api';
import type {TaskPriority,TaskStatus} from './task.service';
export interface TimelineTask {id:string;taskCode:string;title:string;status:TaskStatus;priority:TaskPriority;updatedAt:string;canSchedule:boolean;startDate:string|null;dueDate:string|null;projectId:string;project:{id:string;name:string;projectCode:string};assignee:{id:string;name:string}|null;}
export interface TimelineEdge {id:string;kind:string;sourceTaskId:string;targetTaskId:string;}
export interface TimelinePage {rows:TimelineTask[];edges:TimelineEdge[];dependenciesAvailable:boolean;edgesTruncated:boolean;nextCursor:string|null;}
export type TimelineQuery={from:string;to:string;projectId:string;status:string;priority?:string;assigneeId?:string;clientId?:string;search:string;mode:'scheduled'|'unscheduled';cursor:string;};
export async function getTaskTimeline(query:TimelineQuery,signal?:AbortSignal):Promise<TimelinePage>{
 const params=new URLSearchParams();for(const [key,value] of Object.entries(query))if(value)params.set(key,value);
 const r=await apiClient<{success:boolean;data:TimelinePage}>(`/tasks/timeline?${params.toString()}`,{signal,cache:'no-store'});return r.data;
}
export type ScheduleAnalysis={available:boolean;reason?:string;duration?:number;criticalIds?:string[];slack?:{id:string;days:number}[];conflicts:{sourceTaskId:string;targetTaskId:string}[];incomplete:string[];tasks:{id:string;taskCode:string;title:string}[]};
export async function getScheduleAnalysis(projectId:string,signal?:AbortSignal){return (await apiClient<{success:boolean;data:ScheduleAnalysis}>(`/tasks/timeline/analysis?projectId=${encodeURIComponent(projectId)}`,{signal,cache:'no-store'})).data;}
export async function saveTimelineSchedule(id:string,body:{startDate:string|null;dueDate:string|null;expectedUpdatedAt:string}){return (await apiClient<{success:boolean;data:{id:string;startDate:string|null;dueDate:string|null;updatedAt:string}}>(`/tasks/${encodeURIComponent(id)}/timeline-schedule`,{method:'PATCH',body})).data;}
