"use client";
import { forwardRef, useEffect, useId, useRef, useState, type FocusEventHandler } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { id as indonesian } from "react-day-picker/locale";
import { dateOnly, pickerDate, selectDay, todayJakarta, valueError, type DatePickerKind } from "./date-picker-contract";

type Props={kind:DatePickerKind;value:string|null|undefined;onValueChange:(value:string)=>void;id?:string;name?:string;className?:string;disabled?:boolean;required?:boolean;min?:string;max?:string;placeholder?:string;title?:string;autoFocus?:boolean;onBlur?:()=>void;"aria-label"?:string;"aria-labelledby"?:string;"aria-describedby"?:string;"aria-invalid"?:boolean|"true"|"false"|"grammar"|"spelling";"aria-required"?:boolean|"true"|"false"};
const months=Array.from({length:12},(_,i)=>new Intl.DateTimeFormat("id-ID",{month:"short",timeZone:"UTC"}).format(new Date(Date.UTC(2026,i,1))));
const two=(n:number)=>String(n).padStart(2,"0");
export const AdminDatePicker=forwardRef<HTMLButtonElement,Props>(function AdminDatePicker({kind,value,onValueChange,id,name,className,disabled,required,min,max,placeholder,title,autoFocus,onBlur,...aria},ref){
  const val=value??"", selected=pickerDate(val,kind), today=pickerDate(todayJakarta(),"date")!;
  const [open,setOpen]=useState(false);const [month,setMonth]=useState(selected??today);
  const [draft,setDraft]=useState(val);const proxy=useRef<HTMLInputElement>(null);const trigger=useRef<HTMLButtonElement|null>(null);const generated=useId();const errorId=`${generated}-error`;
  const error=valueError(val,kind,min,max,required);const draftError=valueError(draft,kind,min,max,required);
  useEffect(()=>{proxy.current?.setCustomValidity(error);},[error]);
  useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
  const minDate=min?pickerDate(min,kind):undefined,maxDate=max?pickerDate(max,kind):undefined;
  const from=minDate??new Date(1900,0,1),to=maxDate??new Date(2199,11,31);
  const clamp=(date:Date)=>date<from?from:date>to?to:date;
  const label=selected?new Intl.DateTimeFormat("id-ID",kind==="month"?{month:"long",year:"numeric"}:{day:"numeric",month:"short",year:"numeric"}).format(selected)+(kind==="datetime-local"?` · ${val.slice(11)}`:""):placeholder??(kind==="month"?"Pilih bulan":"Pilih tanggal");
  const close=()=>{setOpen(false);onBlur?.();};
  const commit=(next:string)=>{if(disabled||valueError(next,kind,min,max,required))return;onValueChange(next);close();};
  const choose=(date:Date|undefined)=>{if(!date)return;const next=selectDay(date,kind,draft);if(kind==="datetime-local")setDraft(next);else commit(next);};
  const start=()=>{setDraft(val);setMonth(clamp(selected??today));setOpen(true);};
  const time=draft.slice(11)||"00:00", datePart=draft.slice(0,10);
  const changeTime=(part:"hour"|"minute",next:string)=>{const day=pickerDate(draft,"date")?datePart:dateOnly(clamp(today));const suffix=time.length>5?time.slice(5):"";setDraft(`${day}T${part==="hour"?next:time.slice(0,2)}:${part==="minute"?next:time.slice(3,5)}${suffix}`);};
  const blur:FocusEventHandler<HTMLButtonElement>=()=>onBlur?.();
  return <div className="min-w-0">
    <Popover open={open&&!disabled} onOpenChange={next=>{if(next&&!disabled)start();else close();}}>
      <PopoverTrigger asChild><Button ref={node=>{trigger.current=node;if(typeof ref==="function")ref(node);else if(ref)ref.current=node;}} id={id} type="button" variant="outline" disabled={disabled} autoFocus={autoFocus} title={title} onBlur={blur} aria-label={aria["aria-label"]??(!id&&!aria["aria-labelledby"]?name??(kind==="month"?"Pilih bulan":"Pilih tanggal"):undefined)} aria-labelledby={aria["aria-labelledby"]} aria-describedby={[aria["aria-describedby"],val&&error?errorId:undefined].filter(Boolean).join(" ")||undefined} aria-invalid={aria["aria-invalid"]||!!(val&&error)} aria-required={aria["aria-required"]??required} className={`w-full min-w-0 justify-start gap-2 text-left font-normal ${selected?"":"text-muted-foreground"} ${className??""}`}><CalendarDays className="size-4 shrink-0 text-muted-foreground"/><span className="min-w-0 flex-1 truncate">{label}</span></Button></PopoverTrigger>
      <PopoverContent align="start" className="z-[60] w-auto max-w-[calc(100vw-2rem)] gap-2 p-2">
        {kind==="month"?<div className="w-64 max-w-full space-y-2 p-1"><div className="flex items-center gap-1"><Button type="button" variant="ghost" size="icon-sm" aria-label="Tahun sebelumnya" disabled={month.getFullYear()<=from.getFullYear()} onClick={()=>setMonth(new Date(month.getFullYear()-1,0,1))}><ChevronLeft/></Button><Select value={String(month.getFullYear())} onValueChange={y=>setMonth(new Date(Number(y),0,1))}><SelectTrigger aria-label="Tahun" className="flex-1"><SelectValue/></SelectTrigger><SelectContent className="z-[70] max-h-60">{Array.from({length:to.getFullYear()-from.getFullYear()+1},(_,i)=>String(from.getFullYear()+i)).map(y=><SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select><Button type="button" variant="ghost" size="icon-sm" aria-label="Tahun berikutnya" disabled={month.getFullYear()>=to.getFullYear()} onClick={()=>setMonth(new Date(month.getFullYear()+1,0,1))}><ChevronRight/></Button></div><div className="grid grid-cols-3 gap-1">{months.map((m,i)=>{const date=new Date(month.getFullYear(),i,1),key=dateOnly(date).slice(0,7);return <Button key={i} type="button" size="sm" variant={key===val?"default":"ghost"} disabled={!!valueError(key,kind,min,max)} onClick={()=>choose(date)}>{m}</Button>;})}</div></div>:<Calendar mode="single" selected={pickerDate(draft,kind)} onSelect={choose} month={month} onMonthChange={setMonth} captionLayout="dropdown" startMonth={new Date(from.getFullYear(),from.getMonth(),1)} endMonth={new Date(to.getFullYear(),to.getMonth(),1)} disabled={[{before:from},{after:to}]} today={today} locale={indonesian} weekStartsOn={1} className="rounded-md"/>}
        {kind==="datetime-local"&&<div className="space-y-2 border-t p-2"><p className="text-xs font-medium">Waktu (sesuai format form)</p><div className="flex items-center gap-2"><Select value={time.slice(0,2)} onValueChange={v=>changeTime("hour",v)}><SelectTrigger aria-label="Jam" className="flex-1"><SelectValue/></SelectTrigger><SelectContent className="z-[70] max-h-56">{Array.from({length:24},(_,i)=>two(i)).map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select><span>:</span><Select value={time.slice(3,5)} onValueChange={v=>changeTime("minute",v)}><SelectTrigger aria-label="Menit" className="flex-1"><SelectValue/></SelectTrigger><SelectContent className="z-[70] max-h-56">{Array.from({length:60},(_,i)=>two(i)).map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>{draft&&draftError&&<p role="alert" className="text-xs text-destructive">{draftError}</p>}</div>}
        <div className="flex flex-wrap items-center justify-between gap-1 border-t pt-2"><Button type="button" variant="ghost" size="sm" disabled={!!valueError(selectDay(today,kind,draft),kind,min,max)} onClick={()=>choose(today)}>{kind==="month"?"Bulan ini":"Hari ini"}</Button>{!required&&<Button type="button" variant="ghost" size="sm" onClick={()=>commit("")}><X className="size-3"/>Kosongkan</Button>}{kind==="datetime-local"&&<Button type="button" size="sm" disabled={!draft||!!draftError} onClick={()=>commit(draft)}>Terapkan</Button>}</div>
      </PopoverContent>
    </Popover>
    {/* Visually hidden text control preserves native form validation/submission, never opens a browser date picker. */}
    <input ref={proxy} type="text" className="sr-only" aria-hidden="true" tabIndex={-1} name={name} value={val} disabled={disabled} required={required} onChange={()=>{}} onInvalid={e=>{e.preventDefault();trigger.current?.focus();if(!disabled)start();}}/>
    {val&&error&&<p id={errorId} role="alert" className="mt-1 text-xs text-destructive">{error}</p>}
  </div>;
});
