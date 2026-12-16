'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from '@/components/ui/card';
import type { DashboardFilters } from '../adr-filters';
import { reportOptions,reportMetadata,reportFileName,toCsv,type Report,type ReportKind } from '../adr-export';
import { loadExport } from '../adr-export-load';

function downloadCsv(report:Report,name:string){
 const url=URL.createObjectURL(new Blob([toCsv(report)],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function printReport(report:Report){
 const popup=window.open('','_blank');if(!popup)throw Error('Pop-up diblokir. Izinkan pop-up untuk mencetak laporan.');
 popup.opener=null;
 const doc=popup.document;doc.title=`Catha ERP — ${report.title}`;doc.documentElement.lang='id';
 const style=doc.createElement('style');style.textContent='@page{size:A4 landscape;margin:12mm}body{font:12px system-ui,sans-serif;color:#111;background:white;padding:16px}h1{font-size:20px}p{margin:6px 0;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:6px;border:1px solid #bbb;text-align:left;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}th{background:#eee}button{margin:12px 0;padding:8px 16px}@media print{button{display:none}body{padding:0}}';doc.head.append(style);
 const heading=doc.createElement('h1');heading.textContent=`Catha ERP — ${report.title}`;doc.body.append(heading);
 for(const [label,value] of reportMetadata(report)){const p=doc.createElement('p');p.textContent=`${label}: ${value}`;doc.body.append(p);}
 const button=doc.createElement('button');button.textContent='Print / Save as PDF';button.addEventListener('click',()=>popup.print());doc.body.append(button);
 const table=doc.createElement('table'),head=table.createTHead(),tr=head.insertRow();for(const column of report.columns){const th=doc.createElement('th');th.scope='col';th.textContent=column.label;tr.append(th);}
 const body=table.createTBody();for(const item of report.rows){const r=body.insertRow();for(const value of item.cells)r.insertCell().textContent=value===null?'—':String(value);}
 if(!report.rows.length){const td=body.insertRow().insertCell();td.colSpan=report.columns.length;td.textContent='Tidak ada data pada cakupan ini.';}
 doc.body.append(table);popup.focus();
 // User may also use the explicit print button if the browser delays the dialog.
 popup.print();
}
function ExportPreview({kind,filters,permissions}:{kind:ReportKind;filters:DashboardFilters;permissions:string[]}){
 const [report,setReport]=useState<Report|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const option=reportOptions(filters,permissions).find(o=>o.id===kind);
 const load=async()=>{if(!option?.enabled||loading)return;setLoading(true);setReport(null);setError('');try{setReport(await loadExport(kind,filters,permissions));}catch{setError('Laporan gagal dimuat atau akses ditolak. Coba lagi atau buka laporan detail.');}finally{setLoading(false);}};
 if(!option)return null;
 return <div className="space-y-3"><p className="text-xs text-muted-foreground">{option.description}</p>{!option.enabled&&<p role="status" className="text-xs text-muted-foreground">{option.reason}</p>}
 <div className="flex flex-wrap items-center gap-2"><Button disabled={!option.enabled||loading} onClick={()=>void load()}>{loading?'Memuat…':'Siapkan preview'}</Button>{option.enabled&&option.href&&<Button asChild variant="outline"><Link href={option.href}>Buka laporan detail</Link></Button>}{report&&<><Button variant="outline" onClick={()=>{try{downloadCsv(report,reportFileName(kind,filters));setError('');}catch{setError('CSV gagal dibuat. Coba lagi.');}}}>Download CSV</Button><Button variant="outline" onClick={()=>{try{printReport(report);setError('');}catch{setError('Print gagal atau pop-up diblokir. Izinkan pop-up, atau gunakan CSV.');}}}>Print / Save as PDF</Button></>}</div>
 {loading&&<div role="status" aria-label="Memuat preview" className="h-24 animate-pulse rounded-md bg-muted"/>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 {report&&<section aria-label="Preview laporan" className="space-y-3 rounded-lg border p-3"><div className="space-y-1 text-xs text-muted-foreground">{reportMetadata(report).map(([label,value])=><p key={label} className="break-words"><strong>{label}: </strong>{value}</p>)}</div><p className="text-xs text-muted-foreground">Unduhan dan cetak menggunakan seluruh {report.rows.length} baris hasil preview. Nilai — berarti tidak tersedia; CSV menggunakan sel kosong.</p>{report.rows.length===0?<p className="py-5 text-sm text-muted-foreground">Tidak ada data pada cakupan ini.</p>:<div className="max-h-96 overflow-auto"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-card"><tr className="border-b">{report.columns.map((c,i)=><th scope="col" key={i} className="whitespace-nowrap p-2">{c.label}</th>)}<th scope="col" className="p-2">Detail</th></tr></thead><tbody>{report.rows.map((r,i)=><tr key={i} className="border-b">{r.cells.map((v,j)=><td key={j} className="min-w-24 break-words p-2 tabular-nums">{v??'—'}</td>)}<td className="p-2">{r.href?<Link href={r.href} className="whitespace-nowrap font-medium hover:underline">Buka detail</Link>:'—'}</td></tr>)}</tbody></table></div>}</section>}</div>;
}
export function DashboardExport({filters,permissions}:{filters:DashboardFilters;permissions:string[]}){
 const options=reportOptions(filters,permissions);const [selected,setSelected]=useState<ReportKind|null>(null);
 const kind=options.find(o=>o.id===selected)?.id??options.find(o=>o.enabled)?.id??options[0]?.id;
 if(!kind)return null;
 return <Card className="min-w-0 shadow-none"><CardHeader><CardTitle>Report Export & Drilldown</CardTitle><CardDescription>Siapkan laporan sesuai filter dan izin saat ini. Preview dibuat saat diminta, bukan saat dashboard dibuka. CSV dan cetak berisi hasil yang sama; laporan berpaginasi hanya mengambil halaman pertama (maksimal 50 entitas/baris sesuai kontrak).</CardDescription></CardHeader><CardContent className="space-y-3"><label className="block max-w-lg space-y-1 text-sm"><span>Jenis laporan</span><select className="block h-10 w-full rounded-md border bg-background px-3" value={kind} onChange={e=>setSelected(e.target.value as ReportKind)}>{options.map(o=><option key={o.id} value={o.id}>{o.label}{!o.enabled?' (filter tidak didukung)':''}</option>)}</select></label><ExportPreview key={kind} kind={kind} filters={filters} permissions={permissions}/></CardContent></Card>;
}
