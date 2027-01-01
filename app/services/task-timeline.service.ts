import {apiClient} from '@/lib/api';
import {assertUnreadTaskPage} from '@/lib/task-notification-read-contract';
import type {TaskPriority,TaskStatus} from './task.service';
export interface TimelineTask {unreadNotificationCount?:number;id:string;taskCode:string;title:string;status:TaskStatus;priority:TaskPriority;updatedAt:string;canSchedule:boolean;startDate:string|null;dueDate:string|null;projectId:string;project:{id:string;name:string;projectCode:string};assignments?: {userId:string;user:{id:string;name:string}}[];
assignee:{id:string;name:string}|null;}
export interface TimelineEdge {id:string;kind:string;sourceTaskId:string;targetTaskId:string;}
export interface TimelinePage {unreadOnly?:boolean;rows:TimelineTask[];edges:TimelineEdge[];dependenciesAvailable:boolean;edgesTruncated:boolean;nextCursor:string|null;}
export type TimelineQuery={unreadOnly?:"true";from:string;to:string;projectId:string;status:string;priority?:string;assigneeId?:string;clientId?:string;search:string;mode:'scheduled'|'unscheduled';cursor:string;};
export async function getTaskTimeline(query:TimelineQuery,signal?:AbortSignal):Promise<TimelinePage>{
 const params=new URLSearchParams();for(const [key,value] of Object.entries(query))if(value)params.set(key,value);
 const r=await apiClient<{success:boolean;data:TimelinePage}>(`/tasks/timeline?${params.toString()}`,{signal,cache:'no-store'});assertUnreadTaskPage(query.unreadOnly==='true',r.data?.unreadOnly,r.data?.rows);return r.data;
}
export type ScheduleAnalysis={available:boolean;reason?:string;duration?:number;criticalIds?:string[];slack?:{id:string;days:number}[];conflicts:{sourceTaskId:string;targetTaskId:string}[];incomplete:string[];tasks:{id:string;taskCode:string;title:string}[]};
export async function getScheduleAnalysis(projectId:string,signal?:AbortSignal){return (await apiClient<{success:boolean;data:ScheduleAnalysis}>(`/tasks/timeline/analysis?projectId=${encodeURIComponent(projectId)}`,{signal,cache:'no-store'})).data;}
export async function saveTimelineSchedule(id:string,body:{startDate:string|null;dueDate:string|null;expectedUpdatedAt:string}){return (await apiClient<{success:boolean;data:{id:string;startDate:string|null;dueDate:string|null;updatedAt:string}}>(`/tasks/${encodeURIComponent(id)}/timeline-schedule`,{method:'PATCH',body})).data;}
