import {apiClient} from '@/lib/api';
import type {Rule,Trigger,Condition,Action} from './automation-contract-shared';
export type RuleConfig={name:string;trigger:Trigger;conditions:Condition[];actions:Action[]};
export type AutomationRule=Rule & {name:string;canEdit:boolean;canStop:boolean;createdAt:string;updatedAt:string};
export type Options={fields:{id:string;name:string;type:string;options:{id:string;label:string}[]}[];users:{id:string;name:string}[]};
export type AutomationHistoryRow={id:string;taskId:string;kind:string;status:string;attempts:number;nextAttemptAt:string;lastFailure:string|null;createdAt:string;processedAt:string|null;task:{title:string;taskCode:string};executions:{ruleId:string;ruleRevision:number;status:string;reason:string|null;finishedAt:string|null;rule:{name:string}}[]};
export type Lifecycle='activate'|'pause'|'archive'|'restore';
type Response<T>={success:boolean;data:T};
const base=(taskId:string)=>`/tasks/${encodeURIComponent(taskId)}/automation-rules`;
export const automationService={
 async availability(taskId:string,signal?:AbortSignal){return (await apiClient<Response<{available:boolean}>>(`${base(taskId)}/availability`,{signal,cache:'no-store'})).data;},
 async history(taskId:string,page:number,signal?:AbortSignal){return (await apiClient<Response<{rows:AutomationHistoryRow[];page:number;hasMore:boolean}>>(`${base(taskId)}/history?page=${page}`,{signal,cache:'no-store'})).data;},
 async list(taskId:string,signal?:AbortSignal){return (await apiClient<Response<{projectId:string;projectName:string;rows:AutomationRule[]}>>(base(taskId),{signal,cache:'no-store'})).data;},
 async options(taskId:string,search='',signal?:AbortSignal){return (await apiClient<Response<Options>>(`${base(taskId)}/options?${new URLSearchParams({search})}`,{signal,cache:'no-store'})).data;},
 async create(taskId:string,config:RuleConfig){return (await apiClient<Response<AutomationRule>>(base(taskId),{method:'POST',body:config})).data;},
 async edit(taskId:string,ruleId:string,revision:number,config:RuleConfig){return (await apiClient<Response<AutomationRule>>(`${base(taskId)}/${encodeURIComponent(ruleId)}`,{method:'PATCH',body:{...config,expectedRevision:revision}})).data;},
 async transition(taskId:string,ruleId:string,revision:number,action:Lifecycle){return (await apiClient<Response<AutomationRule>>(`${base(taskId)}/${encodeURIComponent(ruleId)}/lifecycle`,{method:'POST',body:{expectedRevision:revision,action}})).data;}
};
