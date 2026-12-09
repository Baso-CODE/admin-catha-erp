import type { DependencyDirection, TaskDependency } from "@/app/services/task-dependencies.service";
export const directions:DependencyDirection[]=["BLOCKED_BY","BLOCKING","RELATED"];
export const directionLabels:Record<DependencyDirection,string>={BLOCKED_BY:"Blocked by",BLOCKING:"Blocking",RELATED:"Related tasks"};
export function viewEdge(id:string,edge:TaskDependency){
  if(edge.sourceTaskId!==id&&edge.targetTaskId!==id)return null;
  const source=edge.sourceTaskId===id;
  const other=source?edge.targetTask:edge.sourceTask;
  if(!other||other.id===(id)||other.id!==(source?edge.targetTaskId:edge.sourceTaskId))return null;
  const direction:DependencyDirection=edge.kind==="RELATED"?"RELATED":source?"BLOCKING":"BLOCKED_BY";
  return {direction,other,unfinished:direction==="BLOCKED_BY"&&other.status!=="COMPLETED"};
}
export function maxPage(total:number,limit:number){return Math.max(1,Math.ceil(total/Math.max(1,limit)));}
