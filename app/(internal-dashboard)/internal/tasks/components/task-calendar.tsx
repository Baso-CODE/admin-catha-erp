"use client";
import { TaskRecurringIndicator } from "./task-recurring-indicator";
import { TaskDependencyIndicator } from "./task-dependency-indicator";

import { AdminDatePicker } from "@/components/ui/admin-date-picker";
import type { TaskItem } from "@/app/services/task.service";
import type { CustomCatalog, CustomField } from "@/app/services/task-custom-fields.service";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { TaskDetailModal } from "./task-detail-modal";
import { CustomFieldCell } from "./task-custom-table";
import { display } from "./task-custom-fields-section";
import { PUBLICATION_SYSTEM_KEY, calendarCells, isDateInCalendarMonth, jakartaDate, shiftCalendarMonth } from "./calendar-contract";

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

export function TaskCalendar({month,tasks,catalog,permissions,disabled,total,page,totalPages,onFirstPage}:{month:string;tasks:TaskItem[];catalog:CustomCatalog|null;permissions:string[];disabled:boolean;total:number;page:number;totalPages:number;onFirstPage:()=>void}) {
  const fields=catalog?.fields.filter(f=>!f.archivedAt)??[];
  const publication=fields.find(f=>f.systemKey===PUBLICATION_SYSTEM_KEY&&f.type==="DATE");
  const platform=fields.find(f=>f.systemKey==="PLATFORM"),category=fields.find(f=>f.systemKey==="PLATFORM_CATEGORY");
  const today=jakartaDate();
  if(!publication)return <p role="alert" className="rounded-lg border p-4 text-sm text-destructive">Publication Date belum tersedia atau katalog gagal dimuat. Muat ulang setelah administrator memeriksa seed kalender.</p>;
  const groups=new Map<string,TaskItem[]>();
  let invalid=0;
  for(const task of tasks){const value=valueFor(task,publication);if(!isDateInCalendarMonth(value,month)){invalid++;continue;}const rows=groups.get(value)??[];rows.push(task);groups.set(value,rows);}
  const cells=calendarCells(month);
  return <section aria-label="Content Calendar" className="min-w-0 space-y-3">
    <p className="text-xs text-muted-foreground">Hanya task dengan Publication Date pada bulan terpilih ditampilkan. Atur tanggal task tanpa jadwal melalui Table View atau Task Detail. {totalPages>1&&`Kalender dipaginasi: halaman ${page}/${totalPages}, ${tasks.length} dari ${total} task. Gunakan Previous / Next di bawah.`}</p>
    {invalid>0&&<p role="alert" className="text-sm text-destructive">{invalid} task memiliki tanggal yang tidak sesuai hasil kalender. Muat ulang dan periksa data.</p>}
    {tasks.length===0&&<div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Tidak ada task terjadwal pada halaman ini. {page>1&&<Button type="button" size="sm" variant="ghost" onClick={onFirstPage}>Kembali ke halaman pertama</Button>}</div>}
    <div className="min-w-0 overflow-x-auto rounded-lg border bg-card">
      <div className="hidden grid-cols-7 divide-x border-b bg-muted/30 text-center lg:grid">{dayLabels.map(day=><div key={day} className="px-2 py-2 text-xs font-medium">{day}</div>)}</div>
      <div className="grid grid-cols-1 lg:grid-cols-7">
        {cells.map((date,index)=>{
          if(!date)return <div key={`blank-${index}`} className="hidden min-h-28 border-b border-r bg-muted/20 lg:block"/>;
          const entries=groups.get(date)??[];
          return <div key={date} className={`${entries.length?"block":"hidden lg:block"} min-w-0 border-b p-2 lg:min-h-32 lg:border-r ${date===today?"bg-primary/5":""}`}>
            <div className="mb-2 flex items-center justify-between gap-1"><time dateTime={date} className={`text-xs font-medium ${date===today?"rounded-full bg-primary px-2 py-1 text-primary-foreground":"text-muted-foreground"}`}><span className="lg:hidden">{dayLabels[index%7]} </span>{Number(date.slice(8))}<span className="lg:hidden">/{month.slice(5)}</span></time>{entries.length>0&&<span className="text-[10px] text-muted-foreground">{entries.length}</span>}</div>
            <div className="space-y-2">{entries.map(task=><article key={task.id} className={`min-w-0 space-y-1 rounded-md border border-l-[3px] bg-background p-2 ${statusClass[task.status]}`}>
              <TaskDetailModal taskId={task.id} permissions={permissions} trigger={<button type="button" disabled={disabled} className="block w-full break-words text-left text-xs font-medium [overflow-wrap:anywhere] hover:underline">{task.title}</button>}/>
              <p className="break-words text-[10px] text-muted-foreground">{task.taskCode} · {task.status.replaceAll("_"," ")}</p>
              <TaskRecurringIndicator task={task}/> <TaskDependencyIndicator task={task}/>
              <p className="break-words text-[10px] [overflow-wrap:anywhere]">{task.project?.name??"—"} · {task.assignee?.name??"Unassigned"}</p>
              {platform&&<p className="break-words text-[10px] text-muted-foreground [overflow-wrap:anywhere]">{display(platform,valueFor(task,platform))}</p>}
              {category&&<p className="break-words text-[10px] text-muted-foreground [overflow-wrap:anywhere]">{display(category,valueFor(task,category),platform)}</p>}
              <div className="border-t pt-1"><p className="text-[10px] text-muted-foreground">Publication Date</p><CustomFieldCell field={publication} task={task} fields={fields} disabled={disabled} canUpdate={permissions.includes("task.update")}/></div>
            </article>)}</div>
          </div>;
        })}
      </div>
    </div>
  </section>;
}
