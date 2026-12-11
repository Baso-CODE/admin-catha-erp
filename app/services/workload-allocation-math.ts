import type {EffortEntry,WorkloadRow} from './task-workload.service';
export function loadState(minutes:number,capacity:number|null,unknown:number){
 if(capacity!==null&&minutes>capacity)return 'over';
 if(capacity===null||unknown>0)return 'unknown';
 return 'within';
}
export function entryMatchesDay(entry:EffortEntry,day:number|null){return day===null||entry.dailyActive[day]===true;}
export function previewAllocation(source:WorkloadRow,target:WorkloadRow,task:EffortEntry){
 if(source.assigneeId===target.assigneeId||!target.assigneeId||!source.entries.some(e=>e.id===task.id)||source.minutes.length!==target.minutes.length||source.minutes.length!==task.dailyMinutes.length||task.dailyActive.length!==source.minutes.length)throw Error('Snapshot alokasi tidak valid.');
 return source.minutes.map((before,i)=>{const delta=task.dailyMinutes[i],unknown=task.minutes===null&&task.dailyActive[i]?1:0;
  const sourceAfter=before-delta,targetAfter=target.minutes[i]+delta,sourceUnknown=source.unknown[i]-unknown,targetUnknown=target.unknown[i]+unknown;
  if(sourceAfter<0||sourceUnknown<0)throw Error('Snapshot berubah. Muat ulang.');
  return {sourceBefore:before,sourceAfter,sourceUnknown,targetBefore:target.minutes[i],targetAfter,targetUnknown,targetState:loadState(targetAfter,target.capacity[i],targetUnknown)};
 });
}
