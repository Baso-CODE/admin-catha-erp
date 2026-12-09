"use client";
import Link from "next/link";
import { Repeat } from "lucide-react";
import type { TaskDetail } from "@/app/services/task.service";
import { normalizeRecurrence, uuid } from "../recurring/recurrence-contract";
import { formatWib, summary } from "../recurring/recurring-ui-contract";
export function TaskRecurringProvenance({task}:{task:TaskDetail}){
 if(!task.recurringOccurrence)return null;
 const schedule=task.recurringSchedule;
 let frequency:string|null=null,href:string|null=null;
 if(schedule){
  try{href=`/internal/tasks/recurring?schedule=${encodeURIComponent(uuid(schedule.id))}${schedule.status==="ARCHIVED"?"&archived=true":""}`;}catch{}
  try{frequency=summary(normalizeRecurrence(schedule.recurrence));}catch{}
 }
 return <section aria-label="Recurring task source" className="space-y-3 rounded-lg border bg-muted/20 p-3 sm:p-4">
  <h3 className="flex items-center gap-2 font-medium"><Repeat className="size-4" aria-hidden="true"/> Recurring task</h3>
  <dl className="space-y-2 text-sm"><div><dt className="text-xs text-muted-foreground">Scheduled for</dt><dd>{formatWib(task.recurringOccurrence.scheduledFor)}</dd></div>
   {schedule&&<><div><dt className="text-xs text-muted-foreground">Schedule</dt><dd className="break-words font-medium">{schedule.name}</dd></div>{frequency&&<div><dt className="text-xs text-muted-foreground">Frequency</dt><dd>{frequency}</dd></div>}<div><dt className="text-xs text-muted-foreground">Schedule status</dt><dd>{schedule.status}</dd></div></>}
  </dl>{href?<Link href={href} className="inline-flex rounded-md border bg-background px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">View Recurring Schedule</Link>:<p className="text-xs text-muted-foreground">Dibuat otomatis. Detail jadwal hanya tersedia bagi pemilik jadwal yang berwenang.</p>}
 </section>;
}
