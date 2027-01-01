"use client";
import { AdminDatePicker } from "@/components/ui/admin-date-picker";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  startPropertyEdit,
  changePropertyValue,
  propertyChanges,
  dependentCategoryRemovalCount,
  type PropertyDraft,
} from "./task-property-inline-contract";
import { CUSTOM_FIELD_TYPES, customFieldService, type CustomField, type CustomFieldType, type CustomOption, type CustomPerson, type CustomTaskState, type CustomValue } from "@/app/services/task-custom-fields.service";
import { Plus, Pencil, Archive, RotateCcw } from "lucide-react";
import { toast } from "sonner";
const control="min-w-0 w-full rounded-md border border-input bg-background px-2 py-2 text-sm";
const labelType=(t:string)=>t.toLowerCase().replaceAll("_"," ");
const message=(e:unknown)=>e instanceof Error?e.message:"Terjadi kesalahan.";
const isOptions=(t:string)=>t==="SELECT"||t==="MULTI_SELECT";
function selected(v:CustomValue|null|undefined):string[]{return Array.isArray(v)?v:typeof v==="string"?[v]:[];}
export function display(f:CustomField,v:CustomValue|undefined,platform?:CustomField){
 if(v===undefined||v===null)return "—";
 if(f.type==="CHECKBOX")return v===true?"Checked":"Unchecked";
 if(f.type==="PERSON"&&typeof v==="object"&&!Array.isArray(v))return v.label;
 if(isOptions(f.type))return selected(v).map(id=>{const o=f.options.find(x=>x.id===id);if(!o)return "Pilihan tidak tersedia";const parent=platform?.options.find(p=>p.id===o.platformId);return `${parent?parent.label+" / ":""}${o.label}${o.archived?" (arsip)":""}`;}).join(", ")||"—";
 return String(v);
}
function PersonInput({taskId,value,onChange,disabled}:{taskId:string;value:CustomValue|null;onChange:(v:CustomValue|null)=>void;disabled:boolean}){
 const [query,setQuery]=useState("");const [people,setPeople]=useState<CustomPerson[]>([]);const [error,setError]=useState("");const [loading,setLoading]=useState(false);
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{setLoading(true);setError("");customFieldService.people(taskId,query).then(v=>{if(active)setPeople(v);}).catch(e=>{if(active){setPeople([]);setError(message(e));}}).finally(()=>{if(active)setLoading(false);});},250);return()=>{active=false;clearTimeout(timer);};},[taskId,query]);
 const current=typeof value==="object"&&value&&!Array.isArray(value)?value:null;
 return <div className="space-y-1"><div className="flex flex-wrap items-center gap-2"><span>{current?.label??(typeof value==="string"?people.find(p=>p.id===value)?.name??"User dipilih":"Belum dipilih")}</span><Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={()=>onChange(null)}>Kosongkan</Button></div><input className={control} aria-label="Cari user" placeholder="Cari nama atau email" value={query} disabled={disabled} onChange={e=>setQuery(e.target.value)}/>{loading&&<p role="status">Memuat user...</p>}{error&&<p role="alert" className="text-destructive">{error}</p>}<div className="max-h-32 overflow-y-auto rounded border">{people.map(p=><button type="button" key={p.id} disabled={disabled} onClick={()=>onChange({id:p.id,label:p.name})} className="block w-full break-words p-2 text-left text-xs hover:bg-muted">{p.name} · {p.email}</button>)}</div></div>;
}
export function ValueInput({field,value,onChange,taskId,platform,platformValue,disabled}:{field:CustomField;value:CustomValue|null;onChange:(v:CustomValue|null)=>void;taskId:string;platform?:CustomField;platformValue:CustomValue|null;disabled:boolean}){
 const inputId=`custom-${field.id}`;
 if(field.type==="PERSON")return <PersonInput taskId={taskId} value={value} onChange={onChange} disabled={disabled}/>;
 if(field.type==="CHECKBOX")return <select id={inputId} aria-label={field.name} className={control} value={value===null?"":String(value)} disabled={disabled} onChange={e=>onChange(e.target.value===""?null:e.target.value==="true")}><option value="">Empty</option><option value="true">Checked</option><option value="false">Unchecked</option></select>;
 if(isOptions(field.type)){
  const ids=selected(value),platformIds=selected(platformValue);
  const options=field.options.filter(o=>(!o.archived||ids.includes(o.id))&&(field.systemKey!=="PLATFORM_CATEGORY"||platformIds.includes(o.platformId??"")||ids.includes(o.id)));
  const optionLabel=(o:CustomOption)=>{const parent=platform?.options.find(p=>p.id===o.platformId);return `${parent?parent.label+" / ":""}${o.label}${o.archived?" (arsip)":""}`;};
  if(field.type==="SELECT")return <select id={inputId} aria-label={field.name} className={control} disabled={disabled} value={ids[0]??""} onChange={e=>onChange(e.target.value||null)}><option value="">Empty</option>{options.map(o=><option value={o.id} key={o.id}>{optionLabel(o)}</option>)}</select>;
  return <div role="group" aria-label={field.name} className="flex flex-wrap gap-2">{options.length===0&&<span className="text-xs text-muted-foreground">Belum ada pilihan. Pilih platform terlebih dahulu bila diperlukan.</span>}{options.map(o=><label key={o.id} className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs"><input type="checkbox" checked={ids.includes(o.id)} disabled={disabled} onChange={e=>{const next=e.target.checked?[...ids,o.id]:ids.filter(id=>id!==o.id);onChange(next.length?next:null);}}/>{optionLabel(o)}</label>)}</div>;
 }
 if(field.type==="TEXT")return <Textarea
  id={inputId}
  aria-label={field.name}
  placeholder={`Isi ${field.name}...`}
  className="min-h-24 max-h-80 resize-y whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
  rows={3}
  maxLength={2000}
  disabled={disabled}
  value={typeof value==="string"?value:""}
  onChange={e=>onChange(e.target.value===""?null:e.target.value)}
 />;
 const type=field.type==="NUMBER"?"number":field.type==="EMAIL"?"email":field.type==="URL"?"url":field.type==="PHONE"?"tel":"text";
 return (field.type==="DATE"?<AdminDatePicker kind="date" id={inputId} aria-label={field.name} value={typeof value==="string"?value:""} disabled={disabled} onValueChange={v=>onChange(v||null)} />:<input id={inputId} aria-label={field.name} className={control} type={type} step={type==="number"?"any":undefined} maxLength={2000} disabled={disabled} value={typeof value==="string"||typeof value==="number"?value:""} onChange={e=>onChange(e.target.value===""?null:type==="number"?e.target.valueAsNumber:e.target.value)}/>);
}
export function DefinitionEditor({field,platform,onClose,onSave,busy}:{field:CustomField|null;platform?:CustomField;onClose:()=>void;onSave:(body:unknown,id?:string)=>Promise<void>;busy:boolean}){
 const [name,setName]=useState(field?.name??"");const [type,setType]=useState<CustomFieldType>(field?.type??"TEXT");const [options,setOptions]=useState<CustomOption[]>(field?.options??[]);
 const change=(id:string,patch:Partial<CustomOption>)=>setOptions(old=>old.map(o=>o.id===id?{...o,...patch}:o));
 return <form className="space-y-3 rounded-lg border p-3" onSubmit={e=>{e.preventDefault();void onSave({name,type,options:isOptions(type)?options:[],...(field?{expectedUpdatedAt:field.updatedAt}:{})},field?.id);}}>
  <h4 className="font-medium">{field?"Edit field":"Create property"}</h4><label className="block space-y-1">Nama field<input className={control} required maxLength={80} value={name} disabled={busy||!!field?.systemKey} onChange={e=>setName(e.target.value)}/></label>
  <label className="block space-y-1">Property type<select className={control} value={type} disabled={busy||!!field} onChange={e=>{setType(e.target.value as CustomFieldType);setOptions([]);}}>{CUSTOM_FIELD_TYPES.map(t=><option key={t} value={t}>{labelType(t)}</option>)}</select></label>
  {isOptions(type)&&<div className="space-y-2"><p className="text-xs text-muted-foreground">Arsipkan pilihan lama agar data sebelumnya tetap tersimpan.</p>{options.map(o=><div key={o.id} className="grid gap-1 rounded border p-2 sm:grid-cols-[minmax(0,1fr)_auto]"><input className={control} aria-label="Nama pilihan" required maxLength={80} value={o.label} disabled={busy} onChange={e=>change(o.id,{label:e.target.value})}/>{field?.systemKey==="PLATFORM_CATEGORY"&&<select className={control} aria-label="Platform pilihan" required value={o.platformId??""} disabled={busy||field.options.some(x=>x.id===o.id)} onChange={e=>change(o.id,{platformId:e.target.value})}><option value="">Pilih platform</option>{platform?.options.map(p=><option key={p.id} value={p.id}>{p.label}{p.archived?" (arsip)":""}</option>)}</select>}<label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={o.archived} disabled={busy} onChange={e=>change(o.id,{archived:e.target.checked})}/>Arsipkan</label>{!field?.options.some(x=>x.id===o.id)&&<Button type="button" variant="ghost" size="sm" disabled={busy} onClick={()=>setOptions(old=>old.filter(x=>x.id!==o.id))}>Hapus</Button>}</div>)}<Button type="button" variant="outline" size="sm" disabled={busy||options.length>=100} onClick={()=>setOptions(old=>[...old,{id:crypto.randomUUID(),label:"",archived:false,...(field?.systemKey==="PLATFORM_CATEGORY"?{platformId:""}:{})}])}><Plus className="size-4"/> Tambah pilihan</Button></div>}
  <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Batal</Button><Button type="submit" disabled={busy||!name.trim()}>Simpan field</Button></div>
 </form>;
}
export function TaskCustomFieldsSection({taskId,taskUpdatedAt,onRefresh}:{taskId:string;taskUpdatedAt:string;onRefresh:()=>void}){
 const [state,setState]=useState<CustomTaskState|null>(null);
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [draft,setDraft]=useState<PropertyDraft|null>(null);
 const [definition,setDefinition]=useState<CustomField|null|undefined>(undefined);
 const [showArchive,setShowArchive]=useState(false);
 const seq=useRef(0);
 const pending=useRef(false);
 const editorRef=useRef<HTMLDivElement|null>(null);
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[taskId]);

 const load=useCallback(async()=>{
  const n=++seq.current;
  setLoading(true);setError("");
  try{const data=await customFieldService.task(taskId);if(n===seq.current)setState(data);}
  catch(e){if(n===seq.current)setError(message(e));}
  finally{if(n===seq.current)setLoading(false);}
 },[taskId]);
 const editing=draft!==null||definition!==undefined;
 useEffect(()=>{
  if(!editing)void load();
  return()=>{seq.current++;};
 },[load,taskUpdatedAt,editing]);
 const activeFieldId=draft?.fieldId;
 useEffect(()=>{
  if(activeFieldId){
   const control=editorRef.current?.querySelector<HTMLElement>("textarea, input:not([type=hidden]), select, button");
   control?.focus();
  }
 },[activeFieldId]);

 const run=async(fn:()=>Promise<void>)=>{
  if(pending.current)return;
  pending.current=true;setBusy(true);setError("");
  try{await fn();}catch(e){if(alive.current)setError(message(e));else toast.error(message(e));}
  finally{pending.current=false;if(alive.current)setBusy(false);}
 };
 const fields=state?.fields.filter(f=>!f.archivedAt)??[];
 const platform=fields.find(f=>f.systemKey==="PLATFORM");
 const category=fields.find(f=>f.systemKey==="PLATFORM_CATEGORY");
 const existing=Object.fromEntries(state?.values.map(v=>[v.fieldId,v.value])??[]) as Record<string,CustomValue>;
 const beginEdit=(field:CustomField)=>{
  if(!state?.canEdit||loading||busy||pending.current||editing||error)return;
  setDraft(startPropertyEdit(field.id,state.updatedAt,existing));
 };
 const cancelEdit=()=>{
  if(pending.current)return;
  setDraft(null);setError("");
 };
 const setValue=(field:CustomField,value:CustomValue|null)=>{
  if(pending.current)return;
  setDraft(old=>old?changePropertyValue(old,field,value,category):old);
 };
 const saveDefinition=async(body:unknown,id?:string)=>run(async()=>{
  await customFieldService.saveDefinition(body,id);
  window.dispatchEvent(new Event("catha:task-custom-fields-changed"));
  setDefinition(undefined);
  await load();
  toast.success("Field berhasil disimpan");
 });
 const saveValue=()=>run(async()=>{
  if(!state?.canEdit||!draft||loading)return;
  const values=propertyChanges(draft,fields);
  if(values.length){
   const saved=await customFieldService.saveValues(taskId,{expectedUpdatedAt:draft.expectedUpdatedAt,values});
   window.dispatchEvent(new Event("catha:task-custom-fields-changed"));
   if(alive.current){
    setState(old=>old?{...old,updatedAt:saved.updatedAt,values:saved.values}:old);
    onRefresh();
   }
   toast.success("Property berhasil disimpan");
  }
  if(alive.current)setDraft(null);
 });
 const removedCategories=draft?dependentCategoryRemovalCount(draft,category):0;
 return (
  <section aria-label="Custom properties" className="min-w-0 space-y-3 text-sm">
   <div className="flex flex-wrap items-center justify-between gap-2">
    <h3 className="font-medium">Custom properties</h3>
    {state?.canEdit&&fields.length>0&&<span className="text-xs text-muted-foreground">Klik nilai untuk mengedit</span>}
   </div>
   {loading&&<p role="status" className="text-xs text-muted-foreground">Memuat custom fields...</p>}
   {error&&<div role="alert" className="break-words rounded-md border border-destructive/30 p-2 text-sm text-destructive">
     {error}
     {draft&&<p className="text-xs">Draft tetap tersedia. Muat ulang akan membuang perubahan yang belum disimpan.</p>}
     <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={()=>{setDraft(null);setDefinition(undefined);void load();}}>Muat ulang{draft?" (buang draft)":""}</Button>
    </div>}
   {fields.map(f=>{
    const active=draft?.fieldId===f.id;
    const value=existing[f.id];
    const currentValue=draft?.values[f.id]??null;
    const canOpen=!!state?.canEdit&&!editing&&!busy&&!loading&&!error;
    return (
     <div key={f.id} className="grid grid-cols-[minmax(85px,1fr)_minmax(0,2fr)] items-start gap-3 border-b pb-2">
      <div className="min-w-0 break-words pt-2 text-muted-foreground">
       {f.name}<p className="text-[10px]">{labelType(f.type)}</p>
       {state?.canManage&&!editing&&<div className="flex flex-wrap gap-1">
        <Button type="button" variant="ghost" size="sm" aria-label={`Edit definisi ${f.name}`} disabled={busy||loading} onClick={()=>setDefinition(f)}><Pencil className="size-3"/></Button>
        {!f.systemKey&&<Button type="button" variant="ghost" size="sm" aria-label={`Arsipkan ${f.name}`} disabled={busy||loading} onClick={()=>{if(window.confirm(`Arsipkan field ${f.name}? Nilai lama tetap disimpan.`))void saveDefinition({archived:true,expectedUpdatedAt:f.updatedAt},f.id);}}><Archive className="size-3"/></Button>}
       </div>}
      </div>
      <div className="min-w-0 break-words [overflow-wrap:anywhere]">
       {active&&draft?(
        <div ref={editorRef} className="min-w-0 space-y-2 rounded-lg border border-ring/40 bg-muted/20 p-2"
         onKeyDown={e=>{
          if((e.ctrlKey||e.metaKey)&&e.key==="Enter"&&!e.nativeEvent.isComposing){
           e.preventDefault();e.stopPropagation();
           if(!busy&&!loading&&state?.canEdit)void saveValue();
          }
         }}>
         <ValueInput field={f} value={currentValue} taskId={taskId} platform={platform}
          platformValue={platform?draft.values[platform.id]??null:null} onChange={v=>setValue(f,v)} disabled={busy||loading||!state?.canEdit}/>
         {f.type==="TEXT"&&<div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
          <span>Enter untuk baris baru · Ctrl / ⌘ + Enter untuk simpan</span>
          <span>{typeof currentValue==="string"?currentValue.length:0}/2000</span>
         </div>}
         {removedCategories>0&&<p className="text-xs text-muted-foreground" role="status">{removedCategories} kategori yang tidak sesuai platform akan dikosongkan saat disimpan.</p>}
         <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={cancelEdit}>Batal</Button>
          <Button type="button" size="sm" disabled={busy||loading||!state?.canEdit} onClick={()=>void saveValue()}>{busy?"Menyimpan...":"Simpan"}</Button>
         </div>
        </div>
       ):state?.canEdit?(
        <button type="button" aria-label={`Edit nilai ${f.name}`} disabled={!canOpen} onClick={()=>beginEdit(f)}
         className="group flex min-h-9 w-full min-w-0 items-start justify-between gap-2 rounded-md border border-transparent px-2 py-2 text-left transition-colors hover:border-border hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:hover:border-transparent disabled:hover:bg-transparent">
         <span className={`min-w-0 whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${value===undefined||value===null?"text-muted-foreground":""}`}>{value===undefined||value===null?"Kosong — klik untuk isi":display(f,value,platform)}</span>
         {canOpen&&<Pencil className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-70" aria-hidden="true"/>}
        </button>
       ):(
        <div className="px-2 py-2 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{display(f,value,platform)}</div>
       )}
       {!active&&draft&&f.systemKey==="PLATFORM_CATEGORY"&&removedCategories>0&&<p className="px-2 text-xs text-muted-foreground">Kategori akan disesuaikan saat platform disimpan.</p>}
      </div>
     </div>
    );
   })}
   {state?.canManage&&!editing&&<div className="flex flex-wrap gap-2">
     <Button type="button" variant="ghost" size="sm" disabled={busy||loading} onClick={()=>setDefinition(null)}><Plus className="size-4"/> Add Field</Button>
     <Button type="button" variant="ghost" size="sm" onClick={()=>setShowArchive(v=>!v)}>Field arsip</Button>
    </div>}
   {state?.canManage&&showArchive&&!editing&&<div className="space-y-1">
    {state.fields.filter(f=>f.archivedAt).map(f=><div key={f.id} className="flex items-center justify-between gap-2 rounded border p-2"><span>{f.name}</span><Button type="button" variant="ghost" size="sm" disabled={busy||loading} onClick={()=>void saveDefinition({archived:false,expectedUpdatedAt:f.updatedAt},f.id)}><RotateCcw className="size-3"/> Restore</Button></div>)}
    </div>}
   {definition!==undefined&&state?.canManage&&<DefinitionEditor field={definition} platform={platform} busy={busy} onClose={()=>setDefinition(undefined)} onSave={saveDefinition}/>}
  </section>
 );
}
