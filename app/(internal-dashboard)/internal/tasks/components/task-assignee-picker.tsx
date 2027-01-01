"use client";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Popover,PopoverContent,PopoverTrigger} from "@/components/ui/popover";
import {ChevronDown,Users} from "lucide-react";
export type TaskAssigneeOption={value:string;label:string};
export function TaskAssigneePicker({value,options,onChange,disabled=false,label="Assignees"}:{value:string[];options:TaskAssigneeOption[];onChange:(ids:string[])=>void;disabled?:boolean;label?:string}){
 const [open,setOpen]=useState(false),[search,setSearch]=useState(""),[draft,setDraft]=useState<string[]>([]);
 const available=[...options,...value.filter(id=>!options.some(o=>o.value===id)).map(id=>({value:id,label:"Existing assignee"}))];
 const labels=value.map(id=>available.find(o=>o.value===id)?.label??"Assignee");
 return <Popover open={open} onOpenChange={next=>{if(next){setDraft([...value]);setSearch("");}setOpen(next);}}>
  <PopoverTrigger asChild><button type="button" disabled={disabled} aria-label={label} className="flex min-h-9 w-full min-w-0 items-center gap-2 rounded-md border border-input bg-background px-2.5 py-1.5 text-left text-sm hover:bg-muted/50 disabled:opacity-50"><Users className="size-4 shrink-0 text-muted-foreground"/><span className="flex min-w-0 flex-1 flex-wrap gap-1">{labels.length?labels.map((name,i)=><span key={value[i]} className="max-w-full break-words rounded bg-muted px-1.5 py-0.5 text-xs [overflow-wrap:anywhere]">{name}</span>):<span className="text-muted-foreground">Pilih assignees</span>}</span><ChevronDown className="size-4 shrink-0 text-muted-foreground"/></button></PopoverTrigger>
  <PopoverContent align="start" className="z-[80] w-[min(320px,85vw)] p-3 space-y-2" onClick={e=>e.stopPropagation()}>
   <Input autoFocus aria-label="Cari anggota" placeholder="Cari anggota..." value={search} onChange={e=>setSearch(e.target.value)}/>
   <div className="flex justify-between text-xs text-muted-foreground"><span>{draft.length}/20 dipilih</span><button type="button" className="underline" onClick={()=>setDraft([])}>Kosongkan</button></div>
   <div className="max-h-60 overflow-y-auto">{available.filter(o=>draft.includes(o.value)||o.label.toLowerCase().includes(search.toLowerCase())).map(o=><label key={o.value} className="flex cursor-pointer items-start gap-2 rounded px-2 py-2 text-sm hover:bg-muted"><input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={draft.includes(o.value)} disabled={!draft.includes(o.value)&&draft.length>=20} onChange={e=>setDraft(current=>e.target.checked?[...current,o.value]:current.filter(id=>id!==o.value))}/><span className="break-words [overflow-wrap:anywhere]">{o.label}</span></label>)}{!available.some(o=>draft.includes(o.value)||o.label.toLowerCase().includes(search.toLowerCase()))&&<p className="py-3 text-center text-xs text-muted-foreground">Tidak ada anggota.</p>}</div>
   <div className="flex justify-end gap-2 border-t pt-2"><Button type="button" size="sm" variant="outline" onClick={()=>setOpen(false)}>Batal</Button><Button type="button" size="sm" onClick={()=>{onChange([...draft]);setOpen(false);}}>Simpan</Button></div>
  </PopoverContent>
 </Popover>
}
