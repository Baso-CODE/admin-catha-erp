import {taskAssigneeIds,taskAssigneeLabel} from "@/app/services/task-assignees";
import {timelineBar} from '@/app/services/timeline-contract-shared';
import type {TimelineEdge,TimelineTask} from '@/app/services/task-timeline.service';
export type GroupMode='none'|'project'|'assignee'|'status';
export const ROW_HEIGHT=88, GROUP_HEIGHT=32;
export const DAY_WIDTH={day:52,week:30,month:16} as const;
export type LayoutRow={kind:'group';key:string;label:string;count:number;top:number;height:number}|{kind:'task';key:string;task:TimelineTask;top:number;height:number};
export function timelineRows(tasks:readonly TimelineTask[],group:GroupMode){
 const buckets=new Map<string,{label:string;tasks:TimelineTask[]}>();
 for(const t of tasks){const [key,label]=group==='project'?[t.projectId,t.project.name]:group==='assignee'?[taskAssigneeIds(t).join(',')||'unassigned',taskAssigneeLabel(t)]:group==='status'?[t.status,t.status.replace(/_/g,' ')]:['all','All tasks'];let b=buckets.get(key);if(!b){b={label,tasks:[]};buckets.set(key,b);}b.tasks.push(t);}
 let top=0;const rows:LayoutRow[]=[];
 const ordered=[...buckets.entries()].sort(([a,x],[b,y])=>x.label.localeCompare(y.label)||a.localeCompare(b));
 for(const [key,b] of ordered){if(group!=='none'){rows.push({kind:'group',key:'group:'+key,label:b.label,count:b.tasks.length,top,height:GROUP_HEIGHT});top+=GROUP_HEIGHT;}
 for(const task of b.tasks){rows.push({kind:'task',key:'task:'+task.id,task,top,height:ROW_HEIGHT});top+=ROW_HEIGHT;}}
 return {rows,height:top};
}
export function connectorPaths(rows:readonly LayoutRow[],edges:readonly TimelineEdge[],from:string,to:string,dayWidth:number){
 const anchors=new Map<string,{left:number;right:number;y:number;task:TimelineTask;startVisible:boolean;endVisible:boolean}>();
 for(const row of rows){if(row.kind!=='task')continue;const t=row.task,b=timelineBar(t.startDate,t.dueDate,from,to);if(b.kind!=='range'||!b.length)continue;anchors.set(t.id,{left:b.offset*dayWidth+3,right:(b.offset+b.length)*dayWidth-3,y:row.top+row.height/2,task:t,startVisible:!b.clippedStart,endVisible:!b.clippedEnd});}
 const result:{id:string;kind:'BLOCKS'|'RELATED';sourceTaskId:string;targetTaskId:string;d:string}[]=[];const seen=new Set<string>();
 for(const e of edges){if(seen.has(e.id)||e.sourceTaskId===e.targetTaskId||(e.kind!=='BLOCKS'&&e.kind!=='RELATED'))continue;const a=anchors.get(e.sourceTaskId),b=anchors.get(e.targetTaskId);if(!a||!b||a.task.projectId!==b.task.projectId)continue;
 // Only connect actual visible endpoints. A clipped endpoint or partial date is not a known schedule boundary.
 if(!a.endVisible||!b.startVisible)continue;seen.add(e.id);
 const x1=a.right,x2=b.left,y1=a.y,y2=b.y,mid=(y1+y2)/2;
 const d=x2-x1>=16?`M ${x1} ${y1} H ${(x1+x2)/2} V ${y2} H ${x2}`:`M ${x1} ${y1} H ${x1+6} V ${mid} H ${Math.max(0,x2-6)} V ${y2} H ${x2}`;
 result.push({id:e.id,kind:e.kind,sourceTaskId:e.sourceTaskId,targetTaskId:e.targetTaskId,d});}
 return result;
}
