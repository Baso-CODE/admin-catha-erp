"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { activationError, extractActivationToken, validActivationName, validActivationPassword } from "./activation-form-policy";

export function ActivateAccountForm(){
 const token=useRef<string|null>(null),initialized=useRef(false),lock=useRef(false);
 const [ready,setReady]=useState(false),[valid,setValid]=useState(false),[name,setName]=useState(""),[password,setPassword]=useState(""),[confirmation,setConfirmation]=useState(""),[busy,setBusy]=useState(false),[success,setSuccess]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  if(!initialized.current){
   initialized.current=true;
   token.current=extractActivationToken(window.location.hash);
   // The secret is only in memory. No GET activation, storage, query or logs.
   try{window.history.replaceState(window.history.state,"",window.location.pathname);}
   catch{token.current=null;}
  }
  setValid(!!token.current);setReady(true);
 },[]);
 const nameValid=validActivationName(name);
 const passwordValid=validActivationPassword(password,confirmation);
 const meets=nameValid&&passwordValid;
 async function submit(){
  if(lock.current||!token.current||!meets)return;
  lock.current=true;setBusy(true);setError("");
  try{
   const api=process.env.NEXT_PUBLIC_API_URL||"http://localhost:8000";
   const response=await fetch(`${api}/auth/activate-account`,{
    method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",
    body:JSON.stringify({token:token.current,name:name.trim(),password}),
   });
   const body=await response.json().catch(()=>null);
   if(!response.ok||body?.success!==true||body?.data?.activated!==true){setError(activationError(response.status));return;}
   token.current=null;setName("");setPassword("");setConfirmation("");setSuccess(true);
  }catch{setError("Aktivasi belum terkonfirmasi. Coba login terlebih dahulu atau hubungi administrator.");}
  finally{setBusy(false);lock.current=false;}
 }
 return <section className="w-full max-w-md rounded-xl border bg-card text-card-foreground p-6 space-y-5">
  <header className="space-y-1"><h1 className="text-2xl font-bold">Aktivasi Akun Catha ERP</h1><p className="text-sm text-muted-foreground">Isi nama lengkap dan buat password pribadi untuk mengaktifkan akun Anda.</p></header>
  {success?<div className="space-y-3"><p role="status" className="rounded-md border bg-muted/30 p-3 text-sm">Akun berhasil dibuat. Silakan login menggunakan email undangan dan password Anda.</p><Button asChild className="w-full"><Link href="/login">Login</Link></Button></div>:
   !ready?<p role="status">Memuat...</p>:
   !valid?<div className="space-y-3"><p role="alert">Link tidak valid. Buka kembali email undangan atau minta undangan baru.</p><Link className="underline text-sm" href="/login">Kembali ke login</Link></div>:
   <form className="space-y-4" autoComplete="on" onSubmit={e=>{e.preventDefault();void submit();}}>
    <div className="space-y-1"><Label htmlFor="activation-name">Nama lengkap</Label><Input id="activation-name" autoComplete="name" required maxLength={120} disabled={busy} value={name} onChange={e=>setName(e.target.value)} aria-invalid={!!name&&!nameValid}/></div>
    <div className="space-y-1"><Label htmlFor="new-password">Password baru</Label><PasswordInput id="new-password" passwordLabel="password baru" autoComplete="new-password" minLength={15} maxLength={512} required disabled={busy} value={password} onChange={e=>setPassword(e.target.value)} aria-describedby="activation-password-help"/></div>
    <div className="space-y-1"><Label htmlFor="confirm-password">Konfirmasi password</Label><PasswordInput id="confirm-password" passwordLabel="konfirmasi password" autoComplete="new-password" required maxLength={512} disabled={busy} value={confirmation} onChange={e=>setConfirmation(e.target.value)} aria-invalid={!!confirmation&&password!==confirmation}/></div>
    <p id="activation-password-help" className="text-xs text-muted-foreground">Minimal 15 karakter, maksimal 512 byte. Gunakan password unik yang tidak digunakan di akun lain.</p>
    {!!confirmation&&password!==confirmation&&<p className="text-xs text-destructive" role="status">Konfirmasi password belum sama.</p>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button className="w-full" disabled={busy||!meets} type="submit">{busy?"Mengaktifkan...":"Aktifkan Akun"}</Button>
   </form>}
 </section>;
}
