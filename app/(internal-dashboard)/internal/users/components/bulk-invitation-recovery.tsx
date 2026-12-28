import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { invitationService } from "@/app/services/account-invitation.service";
import { exactEmails, readRecovery, type RecoveryInvitation, type RecoveryItem } from "./bulk-recovery-helpers";
type Props={emails:string[];disabled:boolean;allowMutations:boolean;begin:()=>boolean;finish:()=>Promise<void>};
const label={NOT_FOUND:"Belum ditemukan",ACCOUNT_ONLY:"Akun sudah ada",AMBIGUOUS:"Status ambigu — hubungi administrator",PENDING:"Menunggu aktivasi",EXPIRED:"Kedaluwarsa",ACCEPTED:"Undangan diterima",CANCELLED:"Dibatalkan"};
export function BulkInvitationRecovery({emails,disabled,allowMutations,begin,finish}:Props){
 const [items,setItems]=useState<RecoveryItem[]|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[confirm,setConfirm]=useState<{kind:"resend"|"cancel";item:RecoveryInvitation}|null>(null);
 const lock=useRef(false);
 let normalized:string[]=[];
 try{normalized=exactEmails(emails);}catch{}
 async function lookup(){
  if(disabled||lock.current||!normalized.length||!begin())return;
  lock.current=true;setBusy(true);setError("");setNotice("");setConfirm(null);setItems(null);
  try{setItems(readRecovery(await invitationService.lookupBulk({emails:normalized}),normalized));}
  catch{setError("Status belum diketahui. Coba periksa status lagi; jangan buat atau resend otomatis.");}
  finally{try{await finish();}finally{setBusy(false);lock.current=false;}}
 }
 async function mutate(){
  if(disabled||lock.current||!allowMutations||!confirm||!begin())return;
  const {kind,item}=confirm;lock.current=true;setBusy(true);setError("");setNotice("");setItems(null);setConfirm(null);
  try{
   const result=await (kind==="resend"?invitationService.resend(item.id,item.revision):invitationService.cancel(item.id,item.revision));
   if(result.success!==true)throw new Error("Hasil belum diketahui.");
   setNotice(kind==="resend"?"Resend diproses; periksa status SMTP terbaru. Link lama tidak berlaku.":"Undangan dibatalkan.");
  }catch{setError("Aksi gagal atau hasil belum diketahui. Periksa status sebelum melakukan aksi lagi.");}
  // Read-only reconciliation after a mutation; never replay a POST mutation.
  try{setItems(readRecovery(await invitationService.lookupBulk({emails:normalized}),normalized));}
  catch{setError("Status terbaru belum tersedia. Periksa kembali secara manual sebelum aksi berikutnya.");}
  finally{try{await finish();}finally{setBusy(false);lock.current=false;}}
 }
 return <section className="space-y-3 rounded-lg border p-3" aria-label="Pemeriksaan status undangan">
  <h3 className="font-semibold">Periksa status penerima</h3>
  <p className="text-xs text-muted-foreground">Pencarian tepat berdasarkan email, termasuk undangan di luar 100 riwayat terakhir. Tidak membuat akun atau mengirim email.</p>
  <Button type="button" variant="outline" disabled={disabled||busy||!normalized.length||!!confirm} onClick={()=>void lookup()}>{busy&&<Loader2 className="size-4 animate-spin"/>}Periksa status {emails.length} penerima</Button>
  {!normalized.length&&<p className="text-xs text-muted-foreground">Perbaiki email tidak valid atau duplikat terlebih dahulu.</p>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  {notice&&<p role="status" className="text-sm">{notice}</p>}
  {items&&<div className="space-y-2" aria-live="polite">{items.map(item=><div key={item.email} className="space-y-2 rounded-md border p-3 text-sm">
   <strong className="block break-all">{item.email}</strong>
   <span>{item.kind==="INVITATION"?label[item.status]:label[item.kind]}</span>
   {item.kind==="NOT_FOUND"&&<p className="text-xs text-muted-foreground">Belum ditemukan saat pemeriksaan. Ini bukan jaminan request sebelumnya telah berhenti. Periksa ulang sebelum membuat undangan baru.</p>}
   {item.kind==="INVITATION"&&<>
    <p className="text-xs text-muted-foreground">SMTP: {item.deliveryStatus==="ACCEPTED_BY_SMTP"?"Diterima server SMTP (bukan jaminan inbox)":"Belum terkonfirmasi"} · Revisi {item.revision}</p>
    <p className="text-xs text-muted-foreground">Berlaku hingga {new Date(item.expiresAt).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})} WIB</p>
    {item.hasAccount&&<p className="text-xs text-muted-foreground">Akun dengan email ini sudah ada.</p>}
    {item.retryAfterSeconds>0&&<p className="text-xs text-muted-foreground">Cooldown saat diperiksa: {item.retryAfterSeconds} detik. Periksa ulang setelah menunggu.</p>}
    {(item.canResend||item.canCancel)&&<div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" disabled={disabled||busy||!allowMutations||!!confirm||!item.canResend} onClick={()=>setConfirm({kind:"resend",item})}>Resend</Button><Button type="button" size="sm" variant="outline" disabled={disabled||busy||!allowMutations||!!confirm||!item.canCancel} onClick={()=>setConfirm({kind:"cancel",item})}>Batalkan</Button></div>}
   </>}
  </div>)}</div>}
  {confirm&&<div className="space-y-2 rounded-md border bg-muted/40 p-3">
   <p className="break-all text-sm font-medium">{confirm.kind==="resend"?"Kirim ulang undangan ke":"Batalkan undangan"} {confirm.item.email}?</p>
   <p className="text-xs text-muted-foreground">Link sebelumnya tidak berlaku setelah aksi ini berhasil.</p>
   <div className="flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={()=>setConfirm(null)}>Kembali</Button><Button type="button" disabled={disabled||busy||!allowMutations} onClick={()=>void mutate()}>Konfirmasi</Button></div>
  </div>}
 </section>;
}
