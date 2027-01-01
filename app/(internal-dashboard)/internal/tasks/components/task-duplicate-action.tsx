"use client";

import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { taskService, type TaskDetail, type TaskItem } from "@/app/services/task.service";
import { useRouter } from "next/navigation";

type Request = {title:string;expectedUpdatedAt:string;requestId:string;omitBriefImages:boolean};
function containsTaskImage(value:unknown):boolean{
  if(!value||typeof value!=="object"||Array.isArray(value))return false;
  const node=value as {type?:unknown;content?:unknown};
  return node.type==="taskImage"||(Array.isArray(node.content)&&node.content.some(containsTaskImage));
}
export function TaskDuplicateAction({task,onOpenTask}:{task:TaskDetail;onOpenTask:(id:string)=>void}){
  const router=useRouter();
  const [request,setRequest]=useState<Request|null>(null);
  const [result,setResult]=useState<TaskItem|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [attempted,setAttempted]=useState(false);
  const pending=useRef(false);
  const alive=useRef(true);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  const hasImages=containsTaskImage(task.briefDocument);
  const start=()=>{
    setError("");setResult(null);setAttempted(false);
    setRequest({title:task.title.slice(0,193).replace(/[\uD800-\uDBFF]$/,"")+" (Copy)",expectedUpdatedAt:task.updatedAt,requestId:crypto.randomUUID(),omitBriefImages:false});
  };
  const submit=async()=>{
    if(!request||pending.current||request.title.trim().length<2||(!request.omitBriefImages&&hasImages))return;
    pending.current=true;setBusy(true);setError("");setAttempted(true);
    try{
      const created=await taskService.duplicateTask(task.id,request);
      toast.success(`${created.taskCode} berhasil dibuat.`);
      window.dispatchEvent(new Event("catha:task-custom-fields-changed"));
      router.refresh();
      if(alive.current){setResult(created);setRequest(null);}
    }catch(e){
      const message=e instanceof Error?e.message:"Duplicate gagal.";
      if(alive.current)setError(message);else toast.error(message);
    }finally{pending.current=false;if(alive.current)setBusy(false);}
  };
  return <div className="space-y-2">
    {!request&&!result&&<Button type="button" variant="outline" size="sm" onClick={start}><Copy className="mr-1.5 size-4"/>Duplicate Task</Button>}
    {request&&<div className="space-y-3 rounded-lg border bg-muted/20 p-3 text-sm">
      <label className="block space-y-1"><span className="font-medium">Judul task baru</span><Input value={request.title} maxLength={200} disabled={attempted||busy} onChange={e=>setRequest({...request,title:e.target.value})}/></label>
      <p className="text-xs text-muted-foreground">Perubahan yang sudah disimpan akan disalin: project, deskripsi, brief, referensi, properties aktif, priority, assignee dan checklist disalin. Status To Do dan checklist di-reset. Start/due date, attachment, subtask, approval, komentar, riwayat, dependency dan workflow tidak disalin. Publication Date tetap disalin jika terisi. Automation yang aktif tetap berlaku.</p>
      {hasImages&&<label className="flex items-start gap-2 text-xs"><input className="mt-0.5" type="checkbox" checked={request.omitBriefImages} disabled={attempted||busy} onChange={e=>setRequest({...request,omitBriefImages:e.target.checked})}/><span>Salin brief tanpa gambar attachment (gambar diganti penanda teks).</span></label>}
      {error&&<div role="alert" className="space-y-1 text-xs text-destructive"><p>{error}</p><p>Jika koneksi terputus, gunakan Coba Lagi dengan request yang sama agar tidak membuat dua task. Jika task telah berubah, tutup, muat ulang dan periksa hasil sebelum membuat request baru.</p></div>}
      <div className="flex flex-wrap gap-2"><Button type="button" size="sm" onClick={()=>void submit()} disabled={busy||request.title.trim().length<2||(hasImages&&!request.omitBriefImages)}>{busy?"Menduplikasi...":attempted?"Coba Lagi":"Buat Duplicate"}</Button><Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>{setRequest(null);setError("");}}>Batal</Button></div>
    </div>}
    {result&&<div role="status" className="flex flex-wrap items-center gap-2 text-sm"><span>{result.taskCode} dibuat.</span><Button type="button" size="sm" onClick={()=>onOpenTask(result.id)}>Buka task baru</Button><Button type="button" variant="ghost" size="sm" onClick={()=>setResult(null)}>Tutup</Button></div>}
  </div>;
}
