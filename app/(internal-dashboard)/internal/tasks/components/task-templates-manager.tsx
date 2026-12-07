"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LayoutTemplate, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { taskTemplateService, type TaskTemplate, type TemplateCatalog, type TemplateConfig } from "@/app/services/task-templates.service";
import { customFieldService, type CustomField, type CustomValue } from "@/app/services/task-custom-fields.service";
import { normalizeBriefDocument, plainToBriefDocument, type BriefNode } from "./brief-document";
import { RichBriefEditor } from "./task-rich-brief";
import { ValueInput } from "./task-custom-fields-section";
const err=(e:unknown)=>e instanceof Error?e.message:"Terjadi kesalahan.";
const input="w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm";
const blank:TemplateConfig={title:"",description:"",priority:"MEDIUM",briefDocument:null,referenceUrls:[],checklist:[],customValues:[]};
function TemplateEditor({template,fields,busy,onCancel,onSave}:{template:TaskTemplate|null;fields:CustomField[];busy:boolean;onCancel:()=>void;onSave:(body:unknown,id?:string)=>Promise<void>}){
 const base=template?.config??blank;
 const [name,setName]=useState(template?.name??"");
 const [title,setTitle]=useState(base.title),[description,setDescription]=useState(base.description),[priority,setPriority]=useState(base.priority);
 const [initial]=useState<BriefNode>(()=>{try{return normalizeBriefDocument(base.briefDocument??null).document??plainToBriefDocument("");}catch{return plainToBriefDocument("");}});
 const [doc,setDoc]=useState<BriefNode>(initial),[references,setReferences]=useState(base.referenceUrls.join("\n")),[checklist,setChecklist]=useState(base.checklist.join("\n"));
 const [values,setValues]=useState<Record<string,CustomValue>>(Object.fromEntries(base.customValues.map(v=>[v.fieldId,v.value])));
 const eligible=fields.filter(f=>!f.archivedAt&&f.type!=="PERSON");
 const platform=eligible.find(f=>f.systemKey==="PLATFORM"),category=eligible.find(f=>f.systemKey==="PLATFORM_CATEGORY");
 const selected=(v:CustomValue|undefined|null):string[]=>Array.isArray(v)?v:typeof v==="string"?[v]:[];
 function change(f:CustomField,value:CustomValue|null){setValues(old=>{const next={...old};if(value===null)delete next[f.id];else next[f.id]=value;if(f.systemKey==="PLATFORM"&&category){const ids=selected(value),kept=selected(next[category.id]).filter(id=>ids.includes(category.options.find(o=>o.id===id)?.platformId??""));if(kept.length)next[category.id]=kept;else delete next[category.id];}return next;});}
 const unavailable=Object.keys(values).filter(id=>!eligible.some(f=>f.id===id));
 async function save(){try{const normalized=normalizeBriefDocument(doc);if(Object.values(values).some(v=>typeof v==="number"&&!Number.isFinite(v)))throw Error("Angka tidak valid.");await onSave({name,config:{title,description,priority,briefDocument:normalized.document,referenceUrls:references.split(/\r?\n/).map(v=>v.trim()).filter(Boolean),checklist:checklist.split(/\r?\n/).map(v=>v.trim()).filter(Boolean),customValues:Object.entries(values).map(([fieldId,value])=>({fieldId,value}))},...(template?{expectedUpdatedAt:template.updatedAt}:{})},template?.id);}catch(e){toast.error(err(e));}}
 return <div className="space-y-4 rounded-lg border p-3 text-sm">
  <h3 className="font-semibold">{template?"Edit Template":"Create Template"}</h3>
  <label className="block space-y-1">Nama template<input className={input} maxLength={80} value={name} disabled={busy} onChange={e=>setName(e.target.value)}/></label>
  <label className="block space-y-1">Judul task default<input className={input} maxLength={200} value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/></label>
  <label className="block space-y-1">Deskripsi<textarea className={input} rows={4} maxLength={20000} value={description} disabled={busy} onChange={e=>setDescription(e.target.value)}/></label>
  <label className="block space-y-1">Priority<select className={input} disabled={busy} value={priority} onChange={e=>setPriority(e.target.value as TemplateConfig["priority"])}>{["LOW","MEDIUM","HIGH"].map(p=><option key={p}>{p}</option>)}</select></label>
  <section className="min-w-0 space-y-2"><h4 className="font-medium">Rich brief</h4><p className="text-xs text-muted-foreground">Gambar attachment tidak dapat dijadikan default template. Checklist dalam brief direset saat disimpan.</p><RichBriefEditor initial={initial} disabled={busy} onChange={setDoc} attachments={[]}/></section>
  <label className="block space-y-1">References (satu URL per baris)<textarea className={input} rows={3} value={references} disabled={busy} onChange={e=>setReferences(e.target.value)}/></label>
  <label className="block space-y-1">Task Checklist (satu item per baris, maksimal 50)<textarea className={input} rows={5} value={checklist} disabled={busy} onChange={e=>setChecklist(e.target.value)}/></label>
  <details className="space-y-2 rounded border p-3"><summary className="cursor-pointer font-medium">Custom field defaults ({Object.keys(values).length})</summary><p className="text-xs text-muted-foreground">Person diisi setelah task dibuat. Field kosong tidak disalin.</p>
    {unavailable.map(id=><div key={id} className="flex items-center justify-between gap-2 text-destructive"><span>Field tidak tersedia: {fields.find(f=>f.id===id)?.name??id}</span><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={()=>setValues(old=>Object.fromEntries(Object.entries(old).filter(([key])=>key!==id)))}>Hapus default</Button></div>)}
    {eligible.map(f=><div key={f.id} className="space-y-1 border-t pt-2"><p className="font-medium">{f.name}</p><ValueInput field={f} value={values[f.id]??null} onChange={v=>change(f,v)} taskId="" platform={platform} platformValue={platform?values[platform.id]??null:null} disabled={busy}/><Button type="button" variant="ghost" size="sm" disabled={busy||!(f.id in values)} onClick={()=>change(f,null)}>Kosongkan</Button></div>)}
  </details>
  <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Batal</Button><Button type="button" disabled={busy||name.trim().length===0||title.trim().length<2||unavailable.length>0} onClick={()=>void save()}>Simpan template</Button></div>
 </div>;
}
export function TaskTemplatesManager({disabled}:{disabled:boolean}){
 const [open,setOpen]=useState(false),[catalog,setCatalog]=useState<TemplateCatalog|null>(null),[fields,setFields]=useState<CustomField[]>([]),[editor,setEditor]=useState<TaskTemplate|null|undefined>(undefined),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false),seq=useRef(0);
 const load=useCallback(async()=>{const n=++seq.current;setError("");setCatalog(null);try{const [templates,custom]=await Promise.all([taskTemplateService.list(),customFieldService.catalog()]);if(n===seq.current){setCatalog(templates);setFields(custom.fields);}}catch(e){if(n===seq.current)setError(err(e));}},[]);
 useEffect(()=>{if(open)void load();return()=>{seq.current++;};},[open,load]);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError("");try{await fn();}catch(e){setError(err(e));}finally{lock.current=false;setBusy(false);}}
 return <Dialog open={open} onOpenChange={v=>{if(!lock.current){setOpen(v);setEditor(undefined);setCatalog(null);}}}><DialogTrigger asChild><Button type="button" variant="outline" disabled={disabled}><LayoutTemplate className="mr-1 size-4"/> Templates</Button></DialogTrigger><DialogContent className="max-h-[90dvh] min-w-0 overflow-y-auto sm:max-w-3xl"><DialogHeader><DialogTitle>Task Templates</DialogTitle><DialogDescription>Template bersama untuk membuat task berulang secara konsisten.</DialogDescription></DialogHeader>
 {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{!catalog&&!error&&<p role="status">Memuat template...</p>}{!catalog&&error&&<Button type="button" onClick={()=>void load()}>Coba lagi</Button>}
 {catalog&&!catalog.canManage&&<p>Tidak memiliki izin mengelola template.</p>}
 {catalog?.canManage&&<><div className="flex justify-end"><Button type="button" disabled={busy||editor!==undefined} onClick={()=>setEditor(null)}><Plus className="size-4"/> Add Template</Button></div>{editor!==undefined?<TemplateEditor key={editor?.id??"new"} template={editor} fields={fields} busy={busy} onCancel={()=>setEditor(undefined)} onSave={(body,id)=>run(async()=>{await taskTemplateService.save(body,id);setEditor(undefined);await load();toast.success("Template disimpan");})}/>:<div className="space-y-2">{catalog.templates.length===0&&<p className="text-sm text-muted-foreground">Belum ada template. Buat template pertama.</p>}{catalog.templates.map(t=><div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-3"><div className="min-w-0 break-words"><p className="font-medium">{t.name}</p><p className="text-xs text-muted-foreground">{t.archivedAt?"Diarsipkan":"Aktif"}</p></div><div className="flex flex-wrap gap-1"><Button type="button" variant="outline" size="sm" disabled={busy} onClick={()=>void run(async()=>setEditor(await taskTemplateService.get(t.id)))}>Edit</Button><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={()=>{if(window.confirm(`${t.archivedAt?"Pulihkan":"Arsipkan"} template ${t.name}? Task existing tidak berubah.`))void run(async()=>{await taskTemplateService.save({archived:!t.archivedAt,expectedUpdatedAt:t.updatedAt},t.id);await load();});}}>{t.archivedAt?"Restore":"Archive"}</Button></div></div>)}</div>}</>}
 </DialogContent></Dialog>;
}
