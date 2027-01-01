"use client";
import {taskAssigneeLabel} from "@/app/services/task-assignees";
import { TaskRecurringIndicator } from "./task-recurring-indicator";
import { TaskDependencyIndicator } from "./task-dependency-indicator";

import { AdminDatePicker } from "@/components/ui/admin-date-picker";
import type { TaskItem, TaskQuery } from "@/app/services/task.service";
import { useRef, useState, type DragEvent } from "react";
import { CalendarScheduleAction, CalendarScheduleEditor, CalendarUnscheduledQueue, type ScheduleSelection, type ScheduleActions } from "./calendar-scheduling";
import { validPublicationDate } from "./calendar-scheduling-contract";
import type { CustomCatalog, CustomField } from "@/app/services/task-custom-fields.service";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, CalendarDays, Plus } from "lucide-react";
import { CalendarQuickCreate, type CalendarOption } from "./calendar-planning";
import { TaskDetailModal } from "./task-detail-modal";
import { TaskUnreadIndicator } from "./task-unread-indicator";
import { CustomFieldCell } from "./task-custom-table";
import { display } from "./task-custom-fields-section";
import { PUBLICATION_SYSTEM_KEY, jakartaDate, shiftCalendarMonth } from "./calendar-contract";
import { CALENDAR_PRESENTATIONS, type CalendarPresentation, type CalendarWeekSelection, groupCalendarTasks, selectedCalendarWeek, calendarPresentationCells, calendarVisibleSummary, calendarWeekLabel } from "./calendar-presentation";

export function CalendarMonthControls({month,onMonthChange,disabled}:{month:string;onMonthChange:(month:string)=>void;disabled:boolean}) {
  const today=jakartaDate();
  const previous=shiftCalendarMonth(month,-1),next=shiftCalendarMonth(month,1);
  const label=new Intl.DateTimeFormat("id-ID",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(`${month}-01T00:00:00Z`));
  return <section aria-label="Bulan publikasi" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
    <div className="flex min-w-0 items-center gap-2"><CalendarDays className="size-5 shrink-0 text-muted-foreground"/><div><h2 className="text-base font-semibold">{label}</h2><p className="text-xs text-muted-foreground">Publication Date · WIB · bukan Due Date</p></div></div>
    <div className="flex flex-wrap items-center gap-1">
      <Button type="button" variant="outline" size="icon" aria-label="Bulan sebelumnya" disabled={disabled||!previous} onClick={()=>{if(previous)onMonthChange(previous);}}><ChevronLeft className="size-4"/></Button>
      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={()=>onMonthChange(today.slice(0,7))}>Bulan ini</Button>
      <Button type="button" variant="outline" size="icon" aria-label="Bulan berikutnya" disabled={disabled||!next} onClick={()=>{if(next)onMonthChange(next);}}><ChevronRight className="size-4"/></Button>
      <label className="sr-only" htmlFor="catha-calendar-month">Pilih bulan publikasi</label>
      <AdminDatePicker kind="month" id="catha-calendar-month" className="min-w-0 rounded-md border bg-background px-2 py-1.5 text-sm" min="1900-01" max="2199-12" disabled={disabled} value={month} onValueChange={cathaDateValue => {if(/^\d{4}-(0[1-9]|1[0-2])$/.test(cathaDateValue)&&cathaDateValue>="1900-01"&&cathaDateValue<="2199-12")onMonthChange(cathaDateValue);}} />
    </div>
  </section>;
}

const dayLabels=["Sen","Sel","Rab","Kam","Jum","Sab","Min"];
const statusClass:Record<TaskItem["status"],string>={TODO:"border-l-muted-foreground",IN_PROGRESS:"border-l-sky-500",REVIEW:"border-l-amber-500",BLOCKED:"border-l-red-500",COMPLETED:"border-l-emerald-500"};
function valueFor(task:TaskItem,field:CustomField|undefined){return task.customFieldValues?.find(v=>v.fieldId===field?.id)?.value;}

export function TaskCalendar({month,tasks,catalog,permissions,disabled,total,page,totalPages,onFirstPage,presentation,onPresentationChange,weekSelection,onWeekSelectionChange,queueQuery,queueRevision,planningReady,planningProjects,planningAssignees,planningProjectId,planningUserId,planningOptionsLoading}:{month:string;tasks:TaskItem[];catalog:CustomCatalog|null;permissions:string[];disabled:boolean;total:number;page:number;totalPages:number;onFirstPage:()=>void;presentation:CalendarPresentation;onPresentationChange:(mode:CalendarPresentation)=>void;weekSelection:CalendarWeekSelection;onWeekSelectionChange:(selection:CalendarWeekSelection)=>void;queueQuery:TaskQuery;queueRevision:number;planningReady:boolean;planningProjects:CalendarOption[];planningAssignees:CalendarOption[];planningProjectId:string;planningUserId:string;planningOptionsLoading:boolean}) {
  const [selection,setSelection]=useState<ScheduleSelection|null>(null);
  const [quickDate,setQuickDate]=useState<string|null>(null);
  const drag=useRef<TaskItem|null>(null);
  const [dragging,setDragging]=useState(false);
  const fields=catalog?.fields.filter(f=>!f.archivedAt)??[];
  const publication=fields.find(f=>f.systemKey===PUBLICATION_SYSTEM_KEY&&f.type==="DATE");
  const platform=fields.find(f=>f.systemKey==="PLATFORM"),category=fields.find(f=>f.systemKey==="PLATFORM_CATEGORY");
  const today=jakartaDate();
  if(!publication)return <p role="alert" className="rounded-lg border p-4 text-sm text-destructive">Publication Date belum tersedia atau katalog gagal dimuat. Muat ulang setelah administrator memeriksa seed kalender.</p>;
  const canUpdate=permissions.includes("task.update");
  const canCreate=permissions.includes("task.create")&&permissions.includes("task.read")&&canUpdate;
  const createDisabled=disabled||!planningReady||planningOptionsLoading||!planningProjects.length||!!selection||!!quickDate||dragging;
  const actions:ScheduleActions={disabled:disabled||!canUpdate||!!selection||!!quickDate,onPick(task){if(disabled||!canUpdate||selection||quickDate)return;const value=valueFor(task,publication);setSelection({task,date:validPublicationDate(value)?value:(today.startsWith(month)?today:`${month}-01`)});},onDragStart(event,task){if(disabled||!canUpdate||selection||quickDate){event.preventDefault();return;}drag.current=task;setDragging(true);event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("application/x-catha-calendar-task",task.id);},onDragEnd(){drag.current=null;setDragging(false);}};
  function drop(event:DragEvent<HTMLDivElement>,date:string){
    if(!drag.current||disabled||!canUpdate||selection||quickDate)return;
    event.preventDefault();const task=drag.current;drag.current=null;setDragging(false);
    if(event.dataTransfer.getData("application/x-catha-calendar-task")!==task.id||!validPublicationDate(date)||valueFor(task,publication)===date)return;
    setSelection({task,date});
  }
  const {cells,groups,invalid}=groupCalendarTasks(month,tasks,task=>valueFor(task,publication));
  const week=selectedCalendarWeek(cells,month,today,weekSelection);
  const weekCount=cells.length/7;
  const visibleCells=calendarPresentationCells(cells,groups,presentation,week);
  const visible=calendarVisibleSummary(visibleCells,groups);
  const agenda=presentation==="agenda";
  const presentationLabels:Record<CalendarPresentation,string>={month:"Month",week:"Week",agenda:"Agenda"};
  return <section aria-label="Content Calendar" data-catha-task-read-block={dragging || selection || quickDate ? "" : undefined} className="min-w-0 space-y-3">
    <div className="space-y-3 rounded-lg border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Tampilan kalender" className="flex flex-wrap gap-1">
          {CALENDAR_PRESENTATIONS.map(mode=><Button key={mode} type="button" size="sm" variant={mode===presentation?"default":"outline"} aria-pressed={mode===presentation} disabled={disabled} onClick={()=>onPresentationChange(mode)}>{presentationLabels[mode]}</Button>)}
        </div>
        <p role="status" className="text-xs text-muted-foreground">{visible.tasks} task · {visible.days} hari terjadwal pada tampilan ini</p>
        {canCreate&&<Button type="button" variant="outline" size="sm" disabled={createDisabled} onClick={()=>setQuickDate(today.startsWith(month)?today:`${month}-01`)}><Plus className="size-4"/> Quick Create Content</Button>}
      </div>
      {presentation==="week"&&<div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button type="button" variant="outline" size="icon" aria-label="Minggu sebelumnya dalam bulan" disabled={disabled||week===0} onClick={()=>onWeekSelectionChange({month,index:week-1})}><ChevronLeft className="size-4"/></Button>
        <span className="text-sm font-medium">Minggu {week+1}/{weekCount} · {calendarWeekLabel(cells,week)}</span>
        <Button type="button" variant="outline" size="icon" aria-label="Minggu berikutnya dalam bulan" disabled={disabled||week>=weekCount-1} onClick={()=>onWeekSelectionChange({month,index:week+1})}><ChevronRight className="size-4"/></Button>
        <p className="text-xs text-muted-foreground">Minggu Senin–Minggu, terbatas pada bulan terpilih.</p>
      </div>}
      <p className="text-xs text-muted-foreground">Publication Date · WIB. Halaman {page}/{totalPages||1}: {tasks.length} dari {total} task hasil filter bulan ini. Ringkasan di atas hanya menghitung data halaman aktif. {totalPages>1&&"Gunakan Previous / Next di bawah untuk melihat halaman lain."}</p>
      <p className="text-xs text-muted-foreground">Gunakan antrean atau tombol Atur jadwal. Drag task ke tanggal yang tersedia lalu konfirmasi. Due Date tidak digunakan sebagai tanggal publikasi.</p>
    </div>
    <CalendarUnscheduledQueue query={queueQuery} revision={queueRevision} field={publication} permissions={permissions} actions={actions} disabled={disabled||!!selection||!!quickDate}/>
    {quickDate&&<CalendarQuickCreate key={quickDate} date={quickDate} projects={planningProjects} assignees={planningAssignees} selectedProject={planningProjectId} userId={planningUserId} permissions={permissions} disabled={disabled||!planningReady||planningOptionsLoading||!!selection} onClose={()=>setQuickDate(null)}/>}
    {selection&&<CalendarScheduleEditor key={selection.task.id+":"+selection.date} selection={selection} field={publication} disabled={disabled||!canUpdate} onClose={()=>setSelection(null)}/>}
    {invalid>0&&<p role="alert" className="text-sm text-destructive">{invalid} task memiliki tanggal yang tidak sesuai hasil kalender. Muat ulang dan periksa data.</p>}
    {tasks.length===0&&<div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Tidak ada task terjadwal pada halaman ini. {page>1&&<Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={onFirstPage}>Kembali ke halaman pertama</Button>}</div>}
    {tasks.length>0&&visible.tasks===0&&<p role="status" className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Tidak ada task terjadwal pada tampilan ini di halaman aktif. {totalPages>1&&"Periksa juga halaman lain."}</p>}
    <div className="min-w-0 overflow-x-auto rounded-lg border bg-card">
      {!agenda&&<div className="hidden grid-cols-7 divide-x border-b bg-muted/30 text-center lg:grid">{dayLabels.map(day=><div key={day} className="px-2 py-2 text-xs font-medium">{day}</div>)}</div>}
      <div className={agenda?"grid grid-cols-1":"grid grid-cols-1 lg:grid-cols-7"}>
        {visibleCells.map(({date,index})=>{
          if(!date)return <div key={`blank-${index}`} className="hidden min-h-28 border-b border-r bg-muted/20 lg:block"/>;
          const entries=groups.get(date)??[];
          return <div key={date} onDragOver={e=>{if(drag.current&&!disabled&&canUpdate&&!selection&&!quickDate){e.preventDefault();e.dataTransfer.dropEffect="move";}}} onDrop={e=>drop(e,date)} className={`${agenda?"block":entries.length||dragging?"block":"hidden lg:block"} ${dragging&&canUpdate?"outline outline-1 -outline-offset-1 outline-primary/40":""} min-w-0 border-b p-2 ${agenda?"sm:p-3":"lg:min-h-32 lg:border-r"} ${date===today?"bg-primary/5":""}`}>
            <div className="mb-2 flex items-center justify-between gap-1"><time dateTime={date} aria-current={date===today?"date":undefined} className={`text-xs font-medium ${date===today?"rounded-full bg-primary px-2 py-1 text-primary-foreground":"text-muted-foreground"}`}><span className={agenda?"":"lg:hidden"}>{dayLabels[index%7]} </span>{Number(date.slice(8))}<span className={agenda?"":"lg:hidden"}>/{month.slice(5)}</span></time>{entries.length>0&&<span className="text-[10px] text-muted-foreground">{entries.length}</span>}{canCreate&&<Button type="button" variant="ghost" size="icon" className="size-7 shrink-0" disabled={createDisabled} aria-label={`Buat konten ${date}`} onClick={()=>setQuickDate(date)}><Plus className="size-3" aria-hidden="true"/></Button>}</div>
            <div className={agenda?"grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3":"space-y-2"}>{entries.map(task=><article key={task.id} className={`min-w-0 space-y-1 rounded-md border border-l-[3px] bg-background p-2 ${statusClass[task.status]}`}>
              <TaskDetailModal taskId={task.id} permissions={permissions} trigger={<button type="button" disabled={disabled} className="flex w-full min-w-0 items-start gap-1.5 text-left text-xs font-medium hover:underline"><TaskUnreadIndicator count={task.unreadNotificationCount}/><span className="min-w-0 break-words [overflow-wrap:anywhere]">{task.title}</span></button>}/>
              <p className="break-words text-[10px] text-muted-foreground">{task.taskCode} · {task.status.replaceAll("_"," ")}</p>
              <TaskRecurringIndicator task={task}/> <TaskDependencyIndicator task={task}/>
              <p className="break-words text-[10px] [overflow-wrap:anywhere]">{task.project?.name??"—"} · {taskAssigneeLabel(task)}</p>
              {platform&&<p className="break-words text-[10px] text-muted-foreground [overflow-wrap:anywhere]">{display(platform,valueFor(task,platform))}</p>}
              {category&&<p className="break-words text-[10px] text-muted-foreground [overflow-wrap:anywhere]">{display(category,valueFor(task,category),platform)}</p>}
              {canUpdate&&<CalendarScheduleAction task={task} actions={actions}/>}
              <div className="border-t pt-1"><p className="text-[10px] text-muted-foreground">Publication Date</p><CustomFieldCell field={publication} task={task} fields={fields} disabled={disabled} canUpdate={permissions.includes("task.update")}/></div>
            </article>)}</div>
          </div>;
        })}
      </div>
    </div>
  </section>;
}
