export type AssignmentView={assignments?:readonly {userId:string;user:{id:string;name:string}}[];assignee?:{id:string;name:string}|null;assigneeId?:string|null};
export function taskAssigneeMembers(task:AssignmentView){return task.assignments!==undefined?task.assignments.map(a=>a.user):task.assignee?[task.assignee]:task.assigneeId?[{id:task.assigneeId,name:"Assignee"}]:[];}
export function taskAssigneeIds(task:AssignmentView){return taskAssigneeMembers(task).map(u=>u.id).sort();}
export function taskAssigneeLabel(task:AssignmentView){return taskAssigneeMembers(task).map(u=>u.name).join(", ")||"Unassigned";}
export function sameAssigneeIds(a:readonly string[],b:readonly string[]){return [...a].sort().join(",")===[...b].sort().join(",");}
