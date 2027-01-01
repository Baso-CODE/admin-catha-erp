import {apiClient} from '@/lib/api';
export type ResourceValue={minutes:number|null;revision:number};
export type EffortEntry=ResourceValue&{id:string;taskCode:string;title:string;canEdit:boolean;assignedMinutes?:number|null;assignmentCount?:number;kind:string;project:{id:string;name:string};status:string;updatedAt:string;startDate:string|null;dueDate:string|null;dailyActive:boolean[];dailyMinutes:number[]};
export type WorkloadRow={assigneeId:string|null;name:string;daily:number[];scheduled:number;partial:number;unscheduled:number;invalid:number;peak:number;taskDays:number;minutes:number[];unknown:number[];unallocated:number;capacity:(number|null)[];percent:(number|null)[];capacitySetting:ResourceValue|null;entries:EffortEntry[]};
export type WorkloadResult={from:string;to:string;days:string[];fullCapacity:boolean;canAllocate:boolean;rows:WorkloadRow[];totals:{scheduled:number;partial:number;unscheduled:number;invalid:number;taskDays:number}};
export type WorkloadQuery={from:string;to:string;projectId:string};
export async function getTaskWorkload(query:WorkloadQuery,signal?:AbortSignal){
 const params=new URLSearchParams({from:query.from,to:query.to});if(query.projectId)params.set('projectId',query.projectId);
 return (await apiClient<{success:boolean;data:WorkloadResult}>(`/tasks/workload?${params.toString()}`,{signal,cache:'no-store'})).data;
}
export async function reassignWorkloadTask(id:string,assigneeId:string,expectedUpdatedAt:string){return (await apiClient<{success:boolean;data:{id:string;assigneeId:string;updatedAt:string}}>(`/tasks/workload/allocation/${encodeURIComponent(id)}`,{method:'PATCH',body:{assigneeId,expectedUpdatedAt}})).data;}
export async function saveResourceValue(kind:'effort'|'capacity',id:string,value:ResourceValue){return (await apiClient<{success:boolean;data:ResourceValue}>(`/tasks/workload/${kind}/${encodeURIComponent(id)}`,{method:'PATCH',body:{minutes:value.minutes,expectedRevision:value.revision}})).data;}
