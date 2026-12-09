import type { DependencyGraph, DependencyGraphNode } from "@/app/services/task-dependencies.service";

// Deterministic longest-prerequisite layering of the visible BLOCKS DAG.
// RELATED connects components but never affects ordering or blocking.
export const GRAPH_CARD_WIDTH=208, GRAPH_CARD_HEIGHT=90, GRAPH_COLUMN_GAP=84, GRAPH_ROW_GAP=24, GRAPH_PAD=20;
export function graphLayout(graph:DependencyGraph){
  if(graph.nodes.length>60||graph.edges.length>120)throw Error("Graph terlalu besar.");
  const nodes=new Map(graph.nodes.map(n=>[n.id,n]));
  if(!nodes.has(graph.rootId)||nodes.size!==graph.nodes.length)throw Error("Graph tidak valid.");
  const indegree=new Map(graph.nodes.map(n=>[n.id,0])),levels=new Map(graph.nodes.map(n=>[n.id,0])),outgoing=new Map<string,string[]>(),unfinished=new Set<string>(),ids=new Set<string>();
  const compare=(a:string,b:string)=>nodes.get(a)!.taskCode.localeCompare(nodes.get(b)!.taskCode)||a.localeCompare(b);
  for(const edge of graph.edges){
    if(ids.has(edge.id)||!nodes.has(edge.sourceTaskId)||!nodes.has(edge.targetTaskId)||edge.sourceTaskId===edge.targetTaskId||(edge.kind!=="BLOCKS"&&edge.kind!=="RELATED"))throw Error("Graph tidak valid.");
    ids.add(edge.id);
    if(edge.kind!=="BLOCKS")continue;
    const children=outgoing.get(edge.sourceTaskId)??[];children.push(edge.targetTaskId);outgoing.set(edge.sourceTaskId,children);
    indegree.set(edge.targetTaskId,indegree.get(edge.targetTaskId)!+1);
    if(nodes.get(edge.sourceTaskId)!.status!=="COMPLETED")unfinished.add(edge.targetTaskId);
  }
  const ready=[...nodes.keys()].filter(id=>indegree.get(id)===0).sort(compare);let visited=0;
  while(ready.length){const id=ready.shift()!;visited++;for(const child of outgoing.get(id)??[]){levels.set(child,Math.max(levels.get(child)!,levels.get(id)!+1));const n=indegree.get(child)!-1;indegree.set(child,n);if(n===0){ready.push(child);ready.sort(compare);}}}
  if(visited!==nodes.size)throw Error("Graph tidak dapat divisualisasikan karena terdapat siklus.");
  const groups=new Map<number,string[]>();for(const id of [...nodes.keys()].sort(compare)){const level=levels.get(id)!;const group=groups.get(level)??[];group.push(id);groups.set(level,group);}
  const maxLevel=Math.max(...levels.values()),maxRows=Math.max(...[...groups.values()].map(g=>g.length));
  const positions=new Map<string,{node:DependencyGraphNode;x:number;y:number;level:number;unfinished:boolean}>();
  for(const [level,group] of groups)group.forEach((id,i)=>positions.set(id,{node:nodes.get(id)!,x:GRAPH_PAD+level*(GRAPH_CARD_WIDTH+GRAPH_COLUMN_GAP),y:GRAPH_PAD+((maxRows-group.length)/2+i)*(GRAPH_CARD_HEIGHT+GRAPH_ROW_GAP),level,unfinished:unfinished.has(id)}));
  return {positions,width:GRAPH_PAD*2+(maxLevel+1)*GRAPH_CARD_WIDTH+maxLevel*GRAPH_COLUMN_GAP,height:GRAPH_PAD*2+maxRows*GRAPH_CARD_HEIGHT+(maxRows-1)*GRAPH_ROW_GAP};
}
export function timelineRows(nodes:readonly DependencyGraphNode[]){
  return [...nodes].sort((a,b)=>{const x=a.startDate??a.dueDate??"\uffff",y=b.startDate??b.dueDate??"\uffff";return x.localeCompare(y)||a.taskCode.localeCompare(b.taskCode)||a.id.localeCompare(b.id);});
}
export function taskTrail(trail:readonly string[],id:string){
  const index=trail.indexOf(id);if(index!==-1)return trail.slice(0,index+1);
  return trail.length>=30?[trail[0],...trail.slice(-28),id]:[...trail,id];
}
