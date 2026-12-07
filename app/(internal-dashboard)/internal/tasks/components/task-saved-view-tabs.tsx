"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { savedViewService, type SavedView, type SavedViewCatalog, type SavedViewConfig, type ViewVisibility } from "@/app/services/task-saved-views.service";
import { Plus, RefreshCw, Users, UserRound } from "lucide-react";
import { toast } from "sonner";

const message=(e:unknown)=>e instanceof Error?e.message:"Gagal memproses saved view.";
export function useSavedViews(userId:string){
 const [result,setResult]=useState<{userId:string;catalog:SavedViewCatalog|null;error:string}>({userId:"",catalog:null,error:""});
 const [revision,setRevision]=useState(0);
 useEffect(()=>{const controller=new AbortController();savedViewService.list(controller.signal).then(c=>{if(!controller.signal.aborted)setResult({userId,catalog:c,error:""});}).catch(e=>{if(!controller.signal.aborted)setResult({userId,catalog:null,error:message(e)});});return()=>controller.abort();},[userId,revision]);
 return {catalog:result.userId===userId?result.catalog:null,error:result.userId===userId?result.error:"",refresh:()=>setRevision(n=>n+1),upsert:(view:SavedView)=>setResult(old=>old.userId===userId&&old.catalog?{...old,catalog:{...old.catalog,views:[...old.catalog.views.filter(v=>v.id!==view.id),view].sort((a,b)=>a.visibility.localeCompare(b.visibility)||a.name.localeCompare(b.name))}}:old),remove:(id:string)=>setResult(old=>old.userId===userId&&old.catalog?{...old,catalog:{...old.catalog,views:old.catalog.views.filter(v=>v.id!==id)}}:old)};
}

type Store=ReturnType<typeof useSavedViews>;
type Mode="create"|"rename"|"save"|"delete";
export function TaskSavedViewTabs({store,activeId,activate,capture,disabled,canCapture}:{store:Store;activeId:string;activate:(view:SavedView|null)=>void;capture:()=>SavedViewConfig;disabled:boolean;canCapture:boolean}){
 const active=store.catalog?.views.find(v=>v.id===activeId);
 const [mode,setMode]=useState<Mode|null>(null),[name,setName]=useState(""),[visibility,setVisibility]=useState<ViewVisibility>("PERSONAL"),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const [target,setTarget]=useState<SavedView|null>(null);const [snapshot,setSnapshot]=useState<SavedViewConfig|null>(null);const lock=useRef(false);
 function start(next:Mode){if(disabled||lock.current||!store.catalog)return;setError("");setTarget(active??null);setName(next==="create"?"":active?.name??"");setVisibility("PERSONAL");setSnapshot(null);
  if(next==="create"||next==="save"){if(!canCapture)return;try{setSnapshot(capture());}catch(e){toast.error(message(e));return;}}
  setMode(next);
 }
 async function submit(){if(lock.current||!mode||disabled)return;lock.current=true;setBusy(true);setError("");try{
  if(mode==="create"&&snapshot){const row=await savedViewService.create({name,visibility,config:snapshot});store.upsert(row);activate(row);store.refresh();toast.success("View disimpan.");}
  else if(mode==="rename"&&target){const row=await savedViewService.update(target,{name});store.upsert(row);store.refresh();toast.success("Nama view diperbarui. Klik ulang tab untuk memuat versi terbaru.");}
  else if(mode==="save"&&target&&snapshot){const row=await savedViewService.update(target,{config:snapshot});store.upsert(row);activate(row);store.refresh();toast.success("Konfigurasi view disimpan.");}
  else if(mode==="delete"&&target){await savedViewService.remove(target);store.remove(target.id);activate(null);store.refresh();toast.success("View dihapus; task tetap utuh.");}
  setMode(null);
 }catch(e){setError(message(e));}finally{lock.current=false;setBusy(false);}}
 return <section aria-label="Saved views" className="space-y-2 rounded-lg border bg-card p-3">
  <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-medium text-muted-foreground">Saved views</span><Button type="button" variant="ghost" size="sm" disabled={disabled||busy} onClick={store.refresh} aria-label="Refresh saved views"><RefreshCw className="size-4"/></Button><Button type="button" variant="outline" size="sm" disabled={disabled||busy||!store.catalog||!canCapture} onClick={()=>start("create")}><Plus className="size-4"/> Add View</Button></div>
  {store.error&&<p role="alert" className="text-sm text-destructive">{store.error} <Button type="button" variant="ghost" size="sm" onClick={store.refresh}>Coba lagi</Button></p>}
  {!store.catalog&&!store.error&&<p role="status" className="text-xs text-muted-foreground">Memuat saved views...</p>}
  <div className="flex flex-wrap gap-1" role="group" aria-label="Pilih view"><Button type="button" variant={!activeId?"secondary":"ghost"} size="sm" aria-pressed={!activeId} disabled={disabled||busy} onClick={()=>activate(null)}>All Tasks</Button>{store.catalog?.views.map(v=><Button key={v.id} type="button" variant={activeId===v.id?"secondary":"ghost"} size="sm" aria-pressed={activeId===v.id} title={v.visibility==="SHARED"?"Shared view":"Personal view"} disabled={disabled||busy} className="max-w-full" onClick={()=>activate(v)}>{v.visibility==="SHARED"?<Users className="size-4 shrink-0"/>:<UserRound className="size-4 shrink-0"/>}<span className="truncate">{v.name}</span></Button>)}</div>
  {activeId&&store.catalog&&!active&&<p role="alert" className="text-sm text-destructive">Saved view tidak tersedia. Pilih All Tasks atau view lain.</p>}
  {active&&<div className="flex flex-wrap items-center gap-2 border-t pt-2"><span className="text-xs text-muted-foreground">{active.visibility==="SHARED"?"Shared":"Personal"} · Klik view lagi untuk memulihkan konfigurasi tersimpan.</span>{active.canEdit&&<><Button type="button" variant="outline" size="sm" disabled={disabled||busy||!canCapture} onClick={()=>start("save")}>Save current settings</Button><Button type="button" variant="ghost" size="sm" disabled={disabled||busy} onClick={()=>start("rename")}>Rename</Button><Button type="button" variant="ghost" size="sm" disabled={disabled||busy} onClick={()=>start("delete")}>Delete view</Button></>}</div>}
  <Dialog open={mode!==null} onOpenChange={open=>{if(!open&&!lock.current)setMode(null);}}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md"><DialogHeader><DialogTitle>{mode==="create"?"Create saved view":mode==="rename"?"Rename view":mode==="save"?"Save current settings":"Delete saved view"}</DialogTitle><DialogDescription>{mode==="delete"?"Hanya konfigurasi view yang dihapus. Task tidak dihapus.":"View menyimpan konfigurasi yang telah diterapkan, bukan data task atau hak akses."}</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={e=>{e.preventDefault();void submit();}}>
  {(mode==="create"||mode==="rename")&&<label className="block space-y-1 text-sm"><span>View name</span><input className="w-full rounded-md border bg-background px-3 py-2" value={name} maxLength={80} required disabled={busy} onChange={e=>setName(e.target.value)}/></label>}
  {mode==="create"&&<label className="block space-y-1 text-sm"><span>Visibility</span><select className="w-full rounded-md border bg-background px-3 py-2" value={visibility} disabled={busy} onChange={e=>setVisibility(e.target.value as ViewVisibility)}><option value="PERSONAL">Personal — hanya saya</option>{store.catalog?.canManageShared&&<option value="SHARED">Shared — semua user dengan akses Task Management</option>}</select></label>}
  {((mode==="create"&&visibility==="SHARED")||target?.visibility==="SHARED"&&mode!=="create")&&<p className="text-sm text-muted-foreground">Shared view membagikan konfigurasi filter, termasuk teks pencarian dan ID filter. Jangan masukkan informasi rahasia. Perubahan tersimpan berlaku bagi semua pengguna view.</p>}
  {mode==="delete"&&<p className="text-sm">Hapus view <strong>{target?.name}</strong>?</p>}
  {mode==="save"&&<p className="text-sm">Simpan layout, filter, sorting dan konfigurasi kolom saat ini ke <strong>{target?.name}</strong>?</p>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={()=>setMode(null)}>Batal</Button><Button type="submit" variant={mode==="delete"?"destructive":"default"} disabled={busy||disabled||((mode==="create"||mode==="rename")&&!name.trim())}>{busy?"Memproses...":mode==="delete"?"Hapus view":"Simpan"}</Button></div>
  </form></DialogContent></Dialog>
 </section>;
}
