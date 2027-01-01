"use client";
import type {TaskItem} from "@/app/services/task.service";
import {taskAssigneeIds,taskAssigneeLabel,taskAssigneeMembers,sameAssigneeIds} from "@/app/services/task-assignees";
import {TaskAssigneePicker,type TaskAssigneeOption} from "./task-assignee-picker";
export type {TaskAssigneeOption} from "./task-assignee-picker";
export function TaskInlineAssignee({task,options,canEdit,disabled,onChange}:{task:TaskItem;options:TaskAssigneeOption[];canEdit:boolean;disabled:boolean;onChange:(ids:string[])=>void}){
 const ids=taskAssigneeIds(task);
 const available=[...options,...taskAssigneeMembers(task).filter(u=>!options.some(o=>o.value===u.id)).map(u=>({value:u.id,label:u.name}))];
 if(!canEdit)return <span className="text-xs break-words" title={taskAssigneeLabel(task)}>{taskAssigneeLabel(task)}</span>;
 return <TaskAssigneePicker label={`Assignees task ${task.title}`} value={ids} options={available} disabled={disabled} onChange={next=>{if(!sameAssigneeIds(ids,next))onChange(next);}}/>;
}
