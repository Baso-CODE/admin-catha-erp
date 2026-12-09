"use client";
import { useEffect, useRef, useState } from "react";
import { GitBranch, LockKeyhole, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { taskDependencyService, DEPENDENCIES_CHANGED, type DependencyDirection, type DependencyList, type DependencyPage, type DependencyTask, type TaskDependency } from "@/app/services/task-dependencies.service";
import { directions, directionLabels, viewEdge, maxPage } from "./dependency-ui-contract";
const message=(e:unknown)=>e instanceof Error?e.message:"Permintaan dependency gagal.";
function Pager({page,total,limit,disabled,onPage}:{page:number;total:number;limit:number;disabled:boolean;onPage:(p:number)=>void}){
  const max=maxPage(total,limit);
  return <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>Halaman {page} / {max} · {total} hasil</span><div className="flex gap-1"><Button type="button" size="sm" variant="outline" disabled={disabled||page<=1} onClick={()=>onPage(page-1)}>Sebelumnya</Button><Button type="button" size="sm" variant="outline" disabled={disabled||page>=max} onClick={()=>onPage(page+1)}>Berikutnya</Button></div></div>;
}
export function TaskDependencySection({taskId,permissions,onOpenTask}:{taskId:string;permissions:string[];onOpenTask?:(id:string)=>void}){
  const [page,setPage]=useState(1),[revision,setRevision]=useState(0),[list,setList]=useState<DependencyList|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const [picker,setPicker]=useState(false),[direction,setDirection]=useState<DependencyDirection>("BLOCKED_BY"),[search,setSearch]=useState(""),[optionPage,setOptionPage]=useState(1),[options,setOptions]=useState<DependencyPage<DependencyTask>|null>(null),[optionLoading,setOptionLoading]=useState(false),[optionError,setOptionError]=useState(""),[selected,setSelected]=useState<DependencyTask|null>(null);
  const [remove,setRemove]=useState<TaskDependency|null>(null),[busy,setBusy]=useState(false),[mutationError,setMutationError]=useState(""),[notice,setNotice]=useState("");
  const lock=useRef(false),alive=useRef(false);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  useEffect(()=>{
    const ctl=new AbortController();let active=true;
    setLoading(true);setList(null);setError("");
    taskDependencyService.list(taskId,page,ctl.signal).then(r=>{if(active){const max=maxPage(r.total,r.limit);if(page>max)setPage(max);else setList(r);}}).catch(e=>{if(active)setError(message(e));}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;ctl.abort();};
  },[taskId,page,revision]);
  const canWrite=Boolean(list?.canEdit)&&permissions.includes("task.read")&&permissions.includes("task.update")&&permissions.includes("task.manage");
  useEffect(()=>{
    if(!picker||!canWrite)return;
    const ctl=new AbortController();let active=true;
    setOptions(null);setOptionError("");setOptionLoading(true);
    const timer=setTimeout(()=>{taskDependencyService.options(taskId,search,optionPage,ctl.signal).then(r=>{if(active){const max=maxPage(r.total,r.limit);if(optionPage>max)setOptionPage(max);else setOptions(r);}}).catch(e=>{if(active)setOptionError(message(e));}).finally(()=>{if(active)setOptionLoading(false);});},250);
    return()=>{active=false;clearTimeout(timer);ctl.abort();};
  },[picker,canWrite,taskId,search,optionPage]);
  function refresh(){if(lock.current)return;setPicker(false);setSelected(null);setRemove(null);setMutationError("");setRevision(n=>n+1);}
  function openPicker(){if(!canWrite||lock.current)return;setRemove(null);setSearch("");setOptionPage(1);setSelected(null);setDirection("BLOCKED_BY");setOptions(null);setOptionError("");setMutationError("");setNotice("");setPicker(true);}
  async function mutate(action:"create"|"remove"){
    if(lock.current||!canWrite||loading)return;
    if(action==="create"&&(!picker||!selected||optionLoading||!options?.rows.some(r=>r.id===selected.id)))return;
    if(action==="remove"&&(!remove||remove.canRemove!==true||!list?.rows.some(r=>r.id===remove.id&&r.canRemove===true)))return;
    lock.current=true;setBusy(true);setMutationError("");setNotice("");
    try{
      if(action==="create")await taskDependencyService.create(taskId,selected!.id,direction);
      else await taskDependencyService.remove(taskId,remove!.id);
      if(alive.current){setNotice(action==="create"?"Dependency ditambahkan.":"Dependency dihapus.");if(action==="create")setPage(1);}
    }catch(e){if(alive.current)setMutationError(message(e)+" Daftar dimuat ulang; periksa hasil sebelum mengulangi tindakan.");}
    finally{lock.current=false;window.dispatchEvent(new Event(DEPENDENCIES_CHANGED));if(alive.current){setPicker(false);setSelected(null);setRemove(null);setList(null);setLoading(true);setBusy(false);setRevision(n=>n+1);}}
  }
  const shown=(list?.rows??[]).flatMap(edge=>{const view=viewEdge(taskId,edge);return view?[{edge,...view}]:[];});
  return <section aria-label="Task dependencies" className="min-w-0 space-y-3 rounded-lg border p-3 sm:p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold"><GitBranch className="size-4" aria-hidden="true"/>Dependencies</h3><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" disabled={busy||loading} onClick={refresh}><RefreshCw className="size-3.5"/> Muat ulang</Button>{canWrite&&<Button type="button" size="sm" disabled={busy||loading||picker} onClick={openPicker}><Plus className="size-3.5"/> Tambah</Button>}</div></div>
    <p className="text-xs text-muted-foreground">Hanya hubungan yang dapat Anda akses ditampilkan. Task boleh dikerjakan sebelum prasyarat selesai, tetapi penyelesaian tetap divalidasi server.</p>
    {loading&&<p role="status" className="text-sm text-muted-foreground">Memuat dependencies...</p>}
    {error&&<p role="alert" className="text-sm text-destructive break-words">{error}</p>}
    {mutationError&&<p role="alert" className="text-sm text-destructive break-words">{mutationError}</p>}
    {notice&&<p role="status" className="text-sm">{notice}</p>}
    {list&&!loading&&<>
      {!canWrite&&<p className="text-xs text-muted-foreground">Akses baca saja untuk pengelolaan dependency task ini.</p>}
      {list.total===0&&<p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">Tidak ada dependency yang dapat Anda lihat.</p>}
      {directions.map(d=>{const group=shown.filter(r=>r.direction===d);return group.length>0?<div key={d} className="space-y-2"><h4 className="text-xs font-medium text-muted-foreground">{directionLabels[d]} · {group.length} pada halaman ini</h4>{group.map(({edge,other,unfinished})=><div key={edge.id} className="flex items-start gap-2 rounded-md border p-2.5"><span className="mt-1 text-muted-foreground">{unfinished?<LockKeyhole className="size-4 text-amber-600 dark:text-amber-400" aria-hidden="true"/>:<GitBranch className="size-4" aria-hidden="true"/>}</span><div className="min-w-0 flex-1">{onOpenTask?<button type="button" disabled={busy||picker||!!remove} className="block w-full break-words text-left text-sm font-medium [overflow-wrap:anywhere] hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" onClick={()=>onOpenTask(other.id)}>{other.title}</button>:<p className="break-words text-sm font-medium [overflow-wrap:anywhere]">{other.title}</p>}<p className="break-words text-xs text-muted-foreground">{other.taskCode} · {other.status.replaceAll("_"," ")}</p>{unfinished&&<p className="text-xs text-amber-700 dark:text-amber-300">Prasyarat belum selesai</p>}</div>{canWrite&&edge.canRemove===true&&<Button type="button" size="sm" variant="ghost" aria-label={`Hapus dependency ${other.taskCode}`} disabled={busy||picker||!!remove} onClick={()=>{setMutationError("");setNotice("");setRemove(edge);}}><Trash2 className="size-4"/></Button>}</div>)}</div>:null;})}
      {list.total>list.limit&&<Pager page={page} total={list.total} limit={list.limit} disabled={busy||picker||!!remove} onPage={p=>{setList(null);setPage(p);}}/>}
    </>}
    {remove&&canWrite&&<div className="space-y-2 rounded-md border p-3"><p className="text-sm">Hapus hubungan dengan {viewEdge(taskId,remove)?.other.taskCode}? Task terkait tidak dihapus.</p><div className="flex flex-wrap justify-end gap-2"><Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>setRemove(null)}>Batal</Button><Button type="button" size="sm" variant="destructive" disabled={busy} onClick={()=>void mutate("remove")}>{busy?"Memproses...":"Hapus hubungan"}</Button></div></div>}
    {picker&&canWrite&&<div className="min-w-0 space-y-3 rounded-md border bg-muted/20 p-3"><h4 className="text-sm font-semibold">Tambah dependency</h4><label className="block space-y-1 text-xs font-medium">Hubungan<select className="block w-full rounded-md border bg-background p-2 text-sm" value={direction} disabled={busy} onChange={e=>setDirection(e.target.value as DependencyDirection)}>{directions.map(d=><option key={d} value={d}>{directionLabels[d]}</option>)}</select></label><p className="text-xs text-muted-foreground">{direction==="BLOCKED_BY"?"Task ini menunggu task pilihan selesai.":direction==="BLOCKING"?"Task pilihan menunggu task ini selesai.":"Task terkait tanpa aturan completion."}</p><label className="block space-y-1 text-xs font-medium">Cari task satu project<input className="block w-full rounded-md border bg-background p-2 text-sm" placeholder="Judul atau task code" maxLength={120} value={search} disabled={busy} onChange={e=>{setSearch(e.target.value);setSelected(null);setOptions(null);setOptionPage(1);}}/></label>
      {optionLoading&&<p role="status" className="text-xs text-muted-foreground">Mencari task...</p>}{optionError&&<p role="alert" className="text-sm text-destructive">{optionError}</p>}
      {options&&!optionLoading&&<><div className="max-h-56 space-y-1 overflow-y-auto">{options.rows.length===0?<p className="p-2 text-sm text-muted-foreground">Tidak ada task yang dapat dipilih.</p>:options.rows.map(t=><button key={t.id} type="button" aria-pressed={selected?.id===t.id} disabled={busy} className={`block w-full rounded-md border p-2 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring ${selected?.id===t.id?"border-ring bg-muted":"bg-background"}`} onClick={()=>setSelected(t)}><span className="block break-words text-sm font-medium">{t.title}</span><span className="block text-xs text-muted-foreground">{t.taskCode} · {t.status}</span></button>)}</div><Pager page={optionPage} total={options.total} limit={options.limit} disabled={busy} onPage={p=>{setSelected(null);setOptions(null);setOptionPage(p);}}/></>}
      <div className="flex flex-wrap justify-end gap-2"><Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>{setPicker(false);setSelected(null);}}>Batal</Button><Button type="button" size="sm" disabled={busy||!selected||optionLoading||!options} onClick={()=>void mutate("create")}>{busy?"Menyimpan...":"Tambahkan hubungan"}</Button></div></div>}
  </section>;
}
