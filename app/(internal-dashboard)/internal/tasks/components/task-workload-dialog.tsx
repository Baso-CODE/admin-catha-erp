'use client';
import {useEffect,useRef,useState} from 'react';
import {WorkloadAllocation} from './task-workload-allocation';
import {ResourcePanel} from './task-resource-panel';
import {Users,RefreshCw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {monthRange,dateRange} from '@/app/services/timeline-contract-shared';
import {getTaskWorkload,type WorkloadQuery,type WorkloadResult} from '@/app/services/task-workload.service';
type ProjectOption={value:string;label:string};
const control='min-w-0 rounded-md border bg-background px-2 py-1.5 text-sm';
export function TaskWorkloadDialog({permissions,projects,disabled=false}:{permissions:string[];projects:ProjectOption[];disabled?:boolean}){
 const [open,setOpen]=useState(false),[saving,setSaving]=useState(false);
 const lock=useRef(false);
 const acquire=()=>{if(lock.current)return false;lock.current=true;setSaving(true);return true;};
 const release=()=>{lock.current=false;setSaving(false);};
 if(!permissions.includes('task.read'))return null;
 return <Dialog open={open} onOpenChange={value=>{if(!lock.current)setOpen(value);}}><DialogTrigger asChild><Button variant="outline" type="button" disabled={disabled}><Users className="size-4"/> Workload</Button></DialogTrigger><DialogContent className="flex max-h-[88dvh] w-[95vw] max-w-none flex-col overflow-hidden sm:max-w-[1100px]"><DialogHeader><DialogTitle>Workload &amp; Resource Management</DialogTitle><DialogDescription>Distribusi task aktif, estimasi effort dan kapasitas yang dapat Anda akses.</DialogDescription></DialogHeader>{open&&<WorkloadPanel projects={projects} saving={saving} acquire={acquire} release={release}/>}</DialogContent></Dialog>;
}
function WorkloadPanel({projects,saving,acquire,release}:{projects:ProjectOption[];saving:boolean;acquire:()=>boolean;release:()=>void}){
 const [draft,setDraft]=useState<WorkloadQuery>(()=>({...monthRange(),projectId:''}));
 const [query,setQuery]=useState<WorkloadQuery>(draft),[revision,setRevision]=useState(0),[validation,setValidation]=useState('');
 const [result,setResult]=useState<{key:string;data:WorkloadResult|null;error:string}|null>(null);
 const key=JSON.stringify([query,revision]);
 useEffect(()=>{const c=new AbortController();getTaskWorkload(query,c.signal).then(data=>{if(!c.signal.aborted)setResult({key,data,error:''});}).catch(e=>{if(!c.signal.aborted)setResult({key,data:null,error:e instanceof Error?e.message:'Gagal memuat workload.'});});return()=>c.abort();},[query,key]);
 const current=result?.key===key?result:null,data=current?.data;
 const apply=()=>{if(saving)return;try{if(dateRange(draft.from,draft.to).days>31)throw Error('Rentang maksimal 31 hari.');setValidation('');setQuery({...draft});setRevision(r=>r+1);}catch(e){setValidation(e instanceof Error?e.message:'Tanggal tidak valid.');}};
 return <div className="min-h-0 min-w-0 space-y-3 overflow-y-auto">
 <fieldset disabled={saving} className="min-w-0 space-y-3"><form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();apply();}}>
 <label className="flex flex-col gap-1 text-xs">Dari<input type="date" required value={draft.from} onChange={e=>setDraft(p=>({...p,from:e.target.value}))} className={control}/></label>
 <label className="flex flex-col gap-1 text-xs">Sampai<input type="date" required value={draft.to} onChange={e=>setDraft(p=>({...p,to:e.target.value}))} className={control}/></label>
 <label className="flex min-w-0 flex-col gap-1 text-xs">Project<select value={draft.projectId} onChange={e=>setDraft(p=>({...p,projectId:e.target.value}))} className={`${control} max-w-60`}><option value="">Semua project yang dapat diakses</option>{projects.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select></label>
 <Button type="submit" size="sm">Terapkan</Button><Button type="button" size="sm" variant="outline" onClick={()=>setRevision(r=>r+1)} aria-label="Muat ulang workload"><RefreshCw className="size-4"/></Button>
 </form>{validation&&<p role="alert" className="text-sm text-destructive">{validation}</p>}
 <p className="text-xs text-muted-foreground">Rentang aktif: {query.from} – {query.to} (WIB). Selesai dikecualikan. Tanpa tanggal mencakup seluruh backlog aktif dalam filter project; tanggal parsial tidak masuk hitungan harian.</p>
 {!current?<p role="status" className="p-4 text-sm text-muted-foreground">Memuat workload...</p>:current.error?<div role="alert" className="rounded-md border p-3 text-sm text-destructive">{current.error}<Button type="button" variant="outline" size="sm" className="ml-2" onClick={()=>setRevision(r=>r+1)}>Coba lagi</Button></div>:data&&<>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Terjadwal',data.totals.scheduled],['Tanggal parsial',data.totals.partial],['Tanpa tanggal',data.totals.unscheduled],['Tanggal invalid',data.totals.invalid]].map(([label,value])=><div key={label} className="rounded-md border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-semibold tabular-nums">{value}</p></div>)}</div>
 {data.rows.length===0?<p className="rounded-md border border-dashed p-5 text-center text-sm text-muted-foreground">Tidak ada task aktif sesuai filter.</p>:<div className="max-h-[48dvh] overflow-auto rounded-md border"><table className="w-max min-w-full border-separate border-spacing-0 text-sm"><thead className="sticky top-0 z-20 bg-muted"><tr><th scope="col" className="sticky left-0 z-30 min-w-40 border-b border-r bg-muted p-2 text-left">Assignee</th><th scope="col" className="border-b px-2">Task</th><th scope="col" className="border-b px-2">Peak</th><th scope="col" className="border-b px-2">Parsial</th><th scope="col" className="border-b px-2">Backlog</th><th scope="col" className="border-b px-2">Invalid</th>{data.days.map(day=><th scope="col" key={day} className="min-w-12 border-b px-2 py-2 text-xs font-medium" title={day}>{day.slice(8)}<span className="block text-[10px] text-muted-foreground">{day.slice(5,7)}</span></th>)}</tr></thead><tbody>{data.rows.map(row=><tr key={row.assigneeId??'unassigned'}><th scope="row" className="sticky left-0 z-10 max-w-52 border-b border-r bg-background p-2 text-left font-medium"><span className="block truncate" title={row.name}>{row.name}</span></th>{[row.scheduled,row.peak,row.partial,row.unscheduled,row.invalid].map((n,i)=><td key={i} className="border-b px-2 text-center tabular-nums">{n}</td>)}{row.daily.map((n,i)=><td key={data.days[i]} title={`${row.name}: ${n} task aktif pada ${data.days[i]}`} className={`border-b border-l px-2 py-2 text-center tabular-nums ${n===0?'text-muted-foreground':n===1?'bg-blue-500/10':n===2?'bg-blue-500/20':'bg-blue-500/30'}`}>{n}</td>)}</tr>)}</tbody></table></div>}
 <p className="text-xs text-muted-foreground">Peak = jumlah task terjadwal terbanyak pada satu hari. Warna hanya menunjukkan intensitas jumlah task, bukan overload. Anggota tanpa task hanya ditampilkan pada akses manager global tanpa filter project. Termasuk Sabtu/Minggu.</p><ResourcePanel key={key} data={data} acquire={acquire} release={release} onRefresh={()=>setRevision(r=>r+1)}/><WorkloadAllocation key={`allocation-${key}`} data={data} acquire={acquire} release={release} onRefresh={()=>setRevision(r=>r+1)}/></>}
 </fieldset>{saving&&<p role="status" className="text-xs text-muted-foreground">Menyimpan perubahan. Jangan tutup dialog.</p>}
 </div>;
}
