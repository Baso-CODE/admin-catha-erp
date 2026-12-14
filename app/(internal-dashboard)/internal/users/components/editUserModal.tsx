"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type RoleItem, type UserItem, userService } from "@/app/services/userManagement.service";

interface Props {
  userId: string;
  actorIsOwner: boolean;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
}
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Terjadi kesalahan pada server.";
export function EditUserModal({ userId, actorIsOwner, onClose, onSuccess }: Props) {
  const [original, setOriginal] = useState<UserItem | null>(null);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [name, setName] = useState("");

  const [selected, setSelected] = useState<string[]>([]);
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [reload, setReload] = useState(0);
  const busy = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let live = true;
    void (async () => {
      setLoading(true); setLoadError(""); setOriginal(null); setConfirm(false);
      try {
        const [userRes, roleRes] = await Promise.all([userService.getUserById(userId), userService.getRoles()]);
        if (!live) return;
        if (!userRes.success || !roleRes.success || userRes.data.id !== userId || !userRes.data.updatedAt) throw new Error("Data user atau versi belum tersedia.");
        const user = userRes.data;
        setOriginal(user); setName(user.name); setActive(user.isActive);
        setSelected(user.roles.map(r=>r.role.id));
        setRoles(roleRes.data.filter(r=>r.code!=="CLIENT" && (actorIsOwner || !["OWNER","ADMIN"].includes(r.code))));
      } catch (error) { if (live) setLoadError(errorMessage(error)); }
      finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, [userId, actorIsOwner, reload]);
  const originalIds = original?.roles.map(r=>r.role.id) ?? [];
  const roleChanged = [...selected].sort().join(",") !== [...originalIds].sort().join(",");
  const unavailable = original?.roles.map(r=>r.role).filter(r=>!roles.some(a=>a.id===r.id)) ?? [];
  const missingSelected = selected.some(id=>!roles.some(r=>r.id===id));
  const changed = !!original && (name.trim()!==original.name || active!==original.isActive || roleChanged);
  const valid = !!original && !!name.trim() && (!roleChanged || (selected.length>0 && !missingSelected));
  const labels = [...roles,...unavailable];
  const roleNames = (ids: string[]) => ids.map(id=>labels.find(r=>r.id===id)?.name??id).join(", ") || "Tidak ada";
  async function save() {
    if (!original || !valid || !changed || !confirm || busy.current) return;
    busy.current = true; setSaving(true);
    try {
      const result=await userService.updateUser(userId,{
        expectedUpdatedAt:original.updatedAt,
        ...(name.trim()!==original.name?{name:name.trim()}:{}),
        ...(active!==original.isActive?{isActive:active}:{}),
        ...(roleChanged?{roleIds:selected}:{}),
      });
      if (!result.success) throw new Error(result.message || "Gagal menyimpan perubahan.");
      toast.success("Perubahan user berhasil disimpan.");
      onClose();
      await onSuccess();
    } catch(error) {
      toast.error("Gagal atau hasil penyimpanan belum diketahui",{description:errorMessage(error)});
      if (mounted.current) {setConfirm(false);setReload(n=>n+1);}
    } finally {busy.current=false;if(mounted.current)setSaving(false);}
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!busy.current)onClose();}}>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>Edit Pengguna &amp; Role</DialogTitle><DialogDescription>Ubah profil, hak akses, atau status akun. Password tidak diubah melalui form ini.</DialogDescription></DialogHeader>
      {loading ? <p role="status" className="text-sm text-muted-foreground">Memuat data pengguna...</p> : loadError ? <div className="space-y-3"><p role="alert" className="text-sm text-destructive">{loadError}</p><Button variant="outline" onClick={()=>setReload(n=>n+1)}>Coba lagi</Button></div> : original && <form className="space-y-4" onSubmit={e=>{e.preventDefault();if(valid&&changed&&!busy.current)setConfirm(true);}}>
        <fieldset disabled={saving||confirm} className="min-w-0 space-y-4">
          <div className="space-y-2"><Label htmlFor="edit-user-name">Nama lengkap</Label><Input id="edit-user-name" value={name} onChange={e=>setName(e.target.value)} required /></div>
          <div className="space-y-2"><Label htmlFor="edit-user-email">Email</Label><Input id="edit-user-email" type="email" value={original.email} readOnly /><p className="text-xs text-muted-foreground">Email login tidak dapat diubah di sini demi keamanan pemulihan akun.</p></div>
          <div className="space-y-2"><p className="text-sm font-medium">Role akses</p><p className="text-xs text-muted-foreground">Pilih seluruh role yang harus dimiliki user. Role yang tidak dipilih akan dilepas.</p><div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
            {labels.map(role=><label key={role.id} className="flex cursor-pointer items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={selected.includes(role.id)} disabled={unavailable.some(r=>r.id===role.id)&&!selected.includes(role.id)} onChange={e=>setSelected(ids=>e.target.checked?[...ids,role.id]:ids.filter(id=>id!==role.id))}/><span>{role.name}{unavailable.some(r=>r.id===role.id)&&<span className="block text-xs text-muted-foreground">Tidak tersedia; lepaskan jika ingin mengganti role.</span>}</span></label>)}
            {!labels.length&&<p className="text-xs text-muted-foreground">Tidak ada role tersedia.</p>}
          </div>{roleChanged&&(!selected.length||missingSelected)&&<p className="text-xs text-destructive">Pilih minimal satu role aktif dan lepaskan role yang tidak tersedia.</p>}</div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} /> Akun aktif</label>
        </fieldset>
        {confirm&&<div role="alert" className="space-y-2 rounded-md border p-3 text-sm"><p className="font-medium">Konfirmasi perubahan untuk {original.name}</p><p className="break-words">Nama: {original.name} → {name.trim()}</p><p className="break-all">Email: {original.email} (tetap)</p><p>Role: {roleNames(originalIds)} → {roleNames(selected)}</p><p>Status: {original.isActive?"Aktif":"Nonaktif"} → {active?"Aktif":"Nonaktif"}</p><p className="text-xs text-muted-foreground">Perubahan akses, email, dan status mencabut sesi refresh yang aktif. User mungkin perlu login kembali.</p></div>}
        <DialogFooter>{confirm?<><Button type="button" variant="outline" disabled={saving} onClick={()=>setConfirm(false)}>Kembali</Button><Button type="button" disabled={saving} onClick={()=>void save()}>{saving&&<Loader2 className="mr-2 size-4 animate-spin"/>}Konfirmasi simpan</Button></>:<><Button type="button" variant="outline" onClick={onClose}>Batal</Button><Button type="submit" disabled={!valid||!changed||saving}>Simpan perubahan</Button></>}</DialogFooter>
      </form>}
    </DialogContent>
  </Dialog>;
}
