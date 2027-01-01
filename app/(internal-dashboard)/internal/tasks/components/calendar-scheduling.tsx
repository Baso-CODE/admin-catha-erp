"use client";
import {taskAssigneeLabel} from "@/app/services/task-assignees";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, GripVertical, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminDatePicker } from "@/components/ui/admin-date-picker";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { taskService, type TaskItem, type TaskQuery, type TaskListResponse } from "@/app/services/task.service";
import { customFieldService, type CustomField, type CustomTaskState } from "@/app/services/task-custom-fields.service";
import { TaskDetailModal } from "./task-detail-modal";
import { TaskUnreadIndicator } from "./task-unread-indicator";
import { TaskRecurringIndicator } from "./task-recurring-indicator";
import { TaskDependencyIndicator } from "./task-dependency-indicator";
import { CUSTOM_CHANGED } from "./task-custom-table";
import { PUBLICATION_SYSTEM_KEY } from "./calendar-contract";
import { inspectQueuePage, publicationChange, sameTaskVersion, unscheduledQuery, validPublicationDate } from "./calendar-scheduling-contract";

export type ScheduleSelection={task:TaskItem;date:string};
export type ScheduleActions={disabled:boolean;onPick:(task:TaskItem)=>void;onDragStart:(event:DragEvent<HTMLButtonElement>,task:TaskItem)=>void;onDragEnd:()=>void};
const errorText=(e:unknown)=>e instanceof Error?e.message:"Terjadi kesalahan. Muat ulang dan coba lagi.";
export function CalendarScheduleAction({task,actions}:{task:TaskItem;actions:ScheduleActions}) {
 return <Button type="button" size="sm" variant="outline" className="h-auto min-h-7 max-w-full whitespace-normal px-2 py-1 text-xs" disabled={actions.disabled} draggable={!actions.disabled} onDragStart={e=>actions.onDragStart(e,task)} onDragEnd={actions.onDragEnd} onClick={()=>actions.onPick(task)} aria-label={`Atur Publication Date ${task.taskCode}`}><GripVertical className="size-3 shrink-0" aria-hidden="true"/>Atur jadwal</Button>;
}
export function CalendarUnscheduledQueue({query,revision,field,permissions,actions,disabled}:{query:TaskQuery;revision:number;field:CustomField;permissions:string[];actions:ScheduleActions;disabled:boolean}) {
 const [open,setOpen]=useState(false),[page,setPage]=useState(1),[retry,setRetry]=useState(0);
 // Reset pagination when a filter changes, but not on calendar month/page navigation.
 const filterKey=JSON.stringify(unscheduledQuery(query,1));
 const [pageFilter,setPageFilter]=useState(filterKey);
 const activePage=pageFilter===filterKey?page:1;
 const key=JSON.stringify([unscheduledQuery(query,activePage),revision,retry,field.id]);
 const [result,setResult]=useState<{key:string;data:TaskListResponse|null;error:string}|null>(null);
 useEffect(()=>{
  if(!open)return;
  let alive=true;
  const params=JSON.parse(key)[0] as TaskQuery;
  taskService.getTasks(params).then(data=>{
   if(!alive)return;
   const inspected=inspectQueuePage(data,field.id,params.page??1);
   if(inspected.recoveryPage!==null){setPageFilter(filterKey);setPage(inspected.recoveryPage);return;}
   setResult({key,data,error:""});
  }).catch(e=>{if(alive)setResult({key,data:null,error:errorText(e)});});
  return()=>{alive=false;};
 },[open,key,field.id,filterKey]);
 const data=result?.key===key?result.data:null,error=result?.key===key?result.error:"";
 const busy=open&&!data&&!error;
 function go(p:number){setPageFilter(filterKey);setPage(p);}
 return <section aria-label="Antrean konten tanpa jadwal" className="min-w-0 space-y-3 rounded-lg border bg-card p-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Inbox className="size-5 text-muted-foreground"/><div><h3 className="font-semibold text-sm">Unscheduled content</h3><p className="text-xs text-muted-foreground">Task tanpa Publication Date · mengikuti filter workspace, semua bulan.</p></div></div><Button type="button" variant="outline" size="sm" disabled={disabled} aria-expanded={open} onClick={()=>{if(!open)setRetry(n=>n+1);setOpen(v=>!v);}}>{open?"Tutup antrean":"Buka antrean"}</Button></div>
  {open&&<><div className="flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-xs text-muted-foreground">{data?`${data.meta.total} task tanpa jadwal · halaman ${activePage}/${Math.max(1,data.meta.totalPages)}`:busy?"Memuat antrean...":"Antrean belum tersedia"}</p><Button type="button" variant="outline" size="sm" disabled={busy||disabled} onClick={()=>setRetry(n=>n+1)}><RefreshCw className="size-3"/> Refresh</Button></div>
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  {data&&data.data.length===0&&<p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">Tidak ada task tanpa jadwal pada halaman ini.</p>}
  {data&&<div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{data.data.map(task=><article key={task.id} className="min-w-0 space-y-2 rounded-md border bg-background p-3"><TaskDetailModal taskId={task.id} permissions={permissions} trigger={<button type="button" disabled={disabled} className="flex max-w-full min-w-0 items-start gap-1.5 text-left text-sm font-medium hover:underline"><TaskUnreadIndicator count={task.unreadNotificationCount}/><span className="min-w-0 break-words [overflow-wrap:anywhere]">{task.title}</span></button>}/><p className="break-words text-xs text-muted-foreground">{task.taskCode} · {task.status.replaceAll("_"," ")}</p><p className="break-words text-xs text-muted-foreground">{task.project?.name??"—"} · {taskAssigneeLabel(task)}</p><div className="flex flex-wrap gap-1"><TaskRecurringIndicator task={task}/> <TaskDependencyIndicator task={task}/></div>{permissions.includes("task.update")&&<CalendarScheduleAction task={task} actions={{...actions,disabled:actions.disabled||disabled}}/>}</article>)}</div>}
  {data&&<div className="flex flex-wrap items-center justify-end gap-2"><Button type="button" variant="outline" size="sm" disabled={disabled||activePage<=1} onClick={()=>go(activePage-1)}><ChevronLeft className="size-4"/> Sebelumnya</Button><Button type="button" variant="outline" size="sm" disabled={disabled||activePage>=Math.max(1,data.meta.totalPages)} onClick={()=>go(activePage+1)}>Berikutnya <ChevronRight className="size-4"/></Button></div>}</>}
 </section>;
}
export function CalendarScheduleEditor({selection,field,disabled,onClose}:{selection:ScheduleSelection;field:CustomField;disabled:boolean;onClose:()=>void}) {
 const {task}=selection;
 const [state,setState]=useState<CustomTaskState|null>(null),[draft,setDraft]=useState(selection.date),[error,setError]=useState(""),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 const lock=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;let current=true;customFieldService.task(task.id).then(data=>{if(!current)return;if(!sameTaskVersion(task.updatedAt,data.updatedAt)){setFailed(true);setError("Task telah berubah. Tutup dialog dan muat ulang kalender.");return;}setState(data);}).catch(e=>{if(current){setFailed(true);setError(errorText(e));}});return()=>{current=false;alive.current=false;};},[task.id,task.updatedAt]);
 const live=state?.fields.find(f=>f.id===field.id&&f.systemKey===PUBLICATION_SYSTEM_KEY&&f.type==="DATE"&&!f.archivedAt);
 const original=state?.values.find(v=>v.fieldId===field.id)?.value??null;
 const valid=state?.canEdit===true&&!!live&&!failed&&(draft===""||validPublicationDate(draft))&&(draft||null)!==original;
 async function save(){if(lock.current||disabled||!state||!valid)return;lock.current=true;setBusy(true);setError("");try{const body=publicationChange(field.id,state.updatedAt,original,draft);await customFieldService.saveValues(task.id,body);window.dispatchEvent(new Event(CUSTOM_CHANGED));if(alive.current)onClose();}catch(e){if(alive.current){setError(errorText(e)+" Tutup dialog dan muat ulang sebelum mencoba lagi.");setFailed(true);}}finally{lock.current=false;if(alive.current)setBusy(false);}}
 return <Dialog open onOpenChange={v=>{if(!v&&!lock.current)onClose();}}><DialogContent onEscapeKeyDown={e=>{if(lock.current)e.preventDefault();}} onInteractOutside={e=>{if(lock.current)e.preventDefault();}} className="max-h-[90dvh] max-w-[95vw] overflow-y-auto overscroll-contain sm:max-w-lg"><DialogHeader><DialogTitle className="flex items-center gap-2"><CalendarDays className="size-5"/>Atur Publication Date</DialogTitle><DialogDescription>Hanya tanggal publikasi yang diubah, bukan deadline atau status task.</DialogDescription></DialogHeader><div aria-busy={busy||(!state&&!error)} className="min-w-0 space-y-3"><p className="break-words text-sm font-medium">{task.taskCode} · {task.title}</p>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{!state&&!error&&<p role="status" className="text-sm text-muted-foreground">Memeriksa izin dan versi task...</p>}{state&&!state.canEdit&&<p role="alert" className="text-sm text-destructive">Tidak memiliki izin mengubah task ini.</p>}{state&&!live&&<p role="alert" className="text-sm text-destructive">Publication Date tidak tersedia.</p>}{state?.canEdit&&live&&<><p className="text-xs text-muted-foreground">Tanggal sebelumnya: {typeof original==="string"?original:"Belum dijadwalkan"}</p><AdminDatePicker kind="date" aria-label="Tanggal publikasi baru" min="1900-01-01" max="2199-12-31" value={draft} disabled={busy||failed||disabled} onValueChange={setDraft}/><Button type="button" variant="outline" size="sm" disabled={busy||failed||disabled||draft===""} onClick={()=>setDraft("")}>Kosongkan jadwal</Button><p className="text-xs text-muted-foreground">{draft?`Tanggal baru: ${draft}`:"Task akan masuk antrean tanpa jadwal."}</p></>}</div><div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={()=>{if(!lock.current)onClose();}}>Batal</Button><Button type="button" disabled={busy||disabled||!valid} onClick={()=>void save()}>{busy?"Menyimpan...":"Simpan jadwal"}</Button></div></DialogContent></Dialog>;
}
