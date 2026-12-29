import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { invitationService } from "@/app/services/account-invitation.service";
import { eligibleRoles, MAX_PASTE, parsePaste, prepareBatch, readResults, unknownResults, validateDraft, type BulkInput, type BulkResult, type DraftRow, type RoleOption } from "./bulk-invitation-helpers";

import { BulkInvitationRecovery } from "./bulk-invitation-recovery";

type Props={roles:RoleOption[];disabled:boolean;begin:()=>boolean;finish:()=>Promise<void>};
const enabled=process.env.NEXT_PUBLIC_ACCOUNT_BULK_INVITATION_ENABLED==="true";
const labels:Record<BulkResult["status"],string>={
 CREATED:"Undangan tersimpan",INVALID:"Input ditolak",DUPLICATE_IN_BATCH:"Email duplikat",EXISTING_ACCOUNT:"Akun sudah ada",EXISTING_INVITATION:"Undangan sudah ada",FORBIDDEN_ROLE:"Role ditolak",DELIVERY_UNAVAILABLE:"Pengiriman tidak tersedia",UNKNOWN:"Hasil belum diketahui",NOT_PROCESSED:"Belum diproses",
};

export function BulkInvitationPanel({roles,disabled,begin,finish}:Props){
 const [paste,setPaste]=useState(""),[rows,setRows]=useState<DraftRow[]>([]),[error,setError]=useState(""),[confirmation,setConfirmation]=useState<BulkInput[]|null>(null),[results,setResults]=useState<BulkResult[]|null>(null),[sending,setSending]=useState(false);
 const inFlight=useRef(false);
 const options=eligibleRoles(roles),errors=validateDraft(rows,roles);
 const frozen=sending||!!confirmation||!!results;
 const canPreview=rows.length>0&&!errors.some(e=>e.length);
 function preview(){if(disabled||frozen)return;try{setRows(parsePaste(paste));setError("");}catch(e){setRows([]);setError(e instanceof Error?e.message:"Input tidak valid.");}}
 function update(id:number,patch:Partial<DraftRow>){setRows(previous=>previous.map(r=>r.id===id?{...r,...patch}:r));}
 function ask(){if(!enabled||disabled||frozen)return;try{setConfirmation(prepareBatch(rows,roles));setError("");}catch(e){setError(e instanceof Error?e.message:"Periksa semua baris.");}}
 async function send(){
  if(!enabled||disabled||inFlight.current||!confirmation||results)return;
  let batch:BulkInput[];
  try{batch=prepareBatch(rows,roles);if(JSON.stringify(batch)!==JSON.stringify(confirmation))throw new Error("Preview telah berubah. Konfirmasi ulang.");}
  catch(e){setConfirmation(null);setError(e instanceof Error?e.message:"Preview berubah.");return;}
  if(!begin())return;
  inFlight.current=true;setSending(true);setError("");
  try{const response=await invitationService.createBulk({rows:batch});setResults(readResults(response,batch));}
  catch{setResults(unknownResults(batch));setError("Hasil permintaan belum diketahui. Periksa riwayat undangan terlebih dahulu; jangan kirim ulang otomatis.");}
  finally{setConfirmation(null);try{await finish();}finally{setSending(false);inFlight.current=false;}}
 }
 return <section className="space-y-4" aria-label="Undangan massal">
  {!enabled&&<div role="status" className="rounded-md border border-dashed bg-muted/40 p-3 text-sm">Pengiriman massal belum diaktifkan. Anda tetap dapat menyiapkan daftar dan memilih role akses tanpa mengirim email.</div>}
  <div className="space-y-2">
   <Label htmlFor="bulk-invite-paste">Daftar penerima</Label>
   <p className="text-xs text-muted-foreground">Masukkan satu email per baris, maksimal 5. Lanjutkan untuk memilih role akses masing-masing penerima. Jabatan opsional hanya sebagai referensi.</p>
   <textarea id="bulk-invite-paste" rows={5} maxLength={MAX_PASTE} value={paste} disabled={disabled||frozen} onChange={e=>{setPaste(e.target.value);setRows([]);setError("");}} placeholder={"staff1@example.invalid Social Media\nstaff2@example.invalid Video Editor"} className="w-full resize-y rounded-md border border-input bg-background p-3 font-mono text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"/>
   <Button type="button" variant="outline" disabled={disabled||frozen||!paste.trim()} onClick={preview}>Lanjut: Pilih Role Akses</Button>
  </div>
  {error&&<p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
  {!!rows.length&&<div className="space-y-3">
   <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Pilih role akses setiap penerima</h3><span className="text-xs text-muted-foreground">{rows.length} / 5 penerima</span></div>
   {!options.length&&<p role="alert" className="text-sm text-destructive">Tidak ada role yang tersedia untuk bulk.</p>}
   {rows.map((row,index)=><div key={row.id} className="space-y-2 rounded-lg border p-3">
    <div className="flex justify-between gap-2"><Label htmlFor={"bulk-email-"+row.id}>Email penerima {index+1}</Label><Button type="button" size="sm" variant="ghost" disabled={disabled||frozen} onClick={()=>setRows(prev=>prev.filter(r=>r.id!==row.id))}>Hapus</Button></div>
    <Input id={"bulk-email-"+row.id} type="email" required maxLength={254} value={row.email} disabled={disabled||frozen} onChange={e=>update(row.id,{email:e.target.value})}/>
    {!!row.position&&<p className="break-words text-xs text-muted-foreground">Referensi jabatan: {row.position}</p>}
    <fieldset disabled={disabled||frozen} className="space-y-1">
     <legend className="text-sm font-medium">Role akses ({row.roleIds.length})</legend>
     <div className="grid max-h-36 gap-2 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">{options.map(role=><label key={role.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={row.roleIds.includes(role.id)} disabled={!row.roleIds.includes(role.id)&&row.roleIds.length>=30} onChange={e=>update(row.id,{roleIds:e.target.checked?[...row.roleIds,role.id]:row.roleIds.filter(id=>id!==role.id)})}/><span className="break-words">{role.name}</span></label>)}</div>
    </fieldset>
    {!results&&errors[index].length>0&&<ul className="space-y-1 text-xs text-destructive">{errors[index].map(e=><li key={e}>{e}</li>)}</ul>}
   </div>)}
   <p className="text-xs text-muted-foreground">Role dipilih manual. Role administratif dan CLIENT tidak tersedia; server akan memvalidasi setiap akses.</p>
   {!confirmation&&!results&&<Button type="button" disabled={!enabled||disabled||!canPreview} onClick={ask}>Kirim {rows.length} Undangan</Button>}
  </div>}
  {confirmation&&<div className="space-y-3 rounded-lg border bg-muted/30 p-3">
   <p className="text-sm font-semibold">Konfirmasi pengiriman {confirmation.length} undangan individual</p>
   <ul className="space-y-1 text-sm">{confirmation.map((r,i)=><li key={i} className="break-all">{r.email} — {r.roleIds.map(id=>options.find(role=>role.id===id)?.name??"Role tidak tersedia").join(", ")}</li>)}</ul>
   <p className="text-xs text-muted-foreground">Setiap penerima mendapatkan link unik. Nama lengkap dan password diisi sendiri saat aktivasi.</p>
   <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={sending} onClick={()=>setConfirmation(null)}>Kembali</Button><Button type="button" disabled={disabled||sending} onClick={()=>void send()}>{sending&&<Loader2 className="size-4 animate-spin"/>}Konfirmasi kirim</Button></div>
  </div>}
  {results&&<section className="space-y-3 rounded-lg border p-3" aria-live="polite">
   <h3 className="font-semibold">Hasil pengiriman</h3>
   <p className="text-sm">{results.filter(r=>r.status==="CREATED").length} dari {results.length} undangan tersimpan</p>
   {results.map(r=><div key={r.index} className="space-y-1 rounded-md border p-2 text-sm"><strong className="block break-all">{r.email}</strong><span>{labels[r.status]}</span>{r.status==="CREATED"&&<p className="text-xs text-muted-foreground">{r.deliveryStatus==="ACCEPTED_BY_SMTP"?"Diterima server SMTP (bukan jaminan inbox)":"SMTP belum terkonfirmasi; periksa riwayat."}</p>}</div>)}
   <p className="text-xs text-muted-foreground">Tidak ada pengiriman ulang otomatis. Periksa riwayat sebelum membuat batch baru, terutama bila hasil belum diketahui.</p>
   <Button type="button" variant="outline" disabled={disabled||sending} onClick={()=>{setPaste("");setRows([]);setResults(null);setError("");}}>Mulai batch baru</Button>
  </section>}
  {!!rows.length&&!confirmation&&<BulkInvitationRecovery key={JSON.stringify(rows.map(r=>r.email))} emails={rows.map(r=>r.email)} disabled={disabled||sending} allowMutations={enabled} begin={begin} finish={finish}/>}
 </section>;
}
