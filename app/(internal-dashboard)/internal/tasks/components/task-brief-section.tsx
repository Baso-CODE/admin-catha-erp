"use client";

import { useRef, useState, type FormEvent } from "react";
import { ExternalLink, FileText, Link2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { taskService, type TaskDetail } from "@/app/services/task.service";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";

function validUrl(url: string): boolean {
  try {
    if (!/^https?:\/\//i.test(url) || /[\s\\\u0000-\u001f\u007f]/u.test(url) || url.length > 2048) return false;
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol) && !!parsed.hostname && !parsed.username && !parsed.password;
  } catch { return false; }
}

export function TaskBriefSection({ task, permissions, onRefresh }: {
  task: TaskDetail;
  permissions: string[];
  onRefresh: () => void;
}) {
  const canEdit = task.canEditBrief === true && hasPermission(permissions, TASK_PERMISSIONS.UPDATE);
  const [editing, setEditing] = useState(false);
  const [brief, setBrief] = useState("");
  const [references, setReferences] = useState("");
  const [version, setVersion] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const links = task.referenceUrls ?? [];
  const start = () => {
    setBrief(task.brief ?? "");
    setReferences(links.join("\n"));
    setVersion(task.updatedAt);
    setError("");
    setEditing(true);
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit || pending.current) return;
    const urls = references.split(/\r?\n/).map(v => v.trim()).filter(Boolean);
    if (brief.length > 20000 || urls.length > 20 || urls.some(url => !validUrl(url))) {
      setError("Brief maksimal 20.000 karakter. Masukkan maksimal 20 URL HTTP/HTTPS yang valid, satu per baris.");
      return;
    }
    if (new Set(urls).size !== urls.length) { setError("Referensi tidak boleh duplikat."); return; }
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      await taskService.updateTask(task.id, { brief: brief.trim() ? brief : null, referenceUrls: urls, expectedUpdatedAt: version });
      toast.success("Brief dan referensi berhasil disimpan.");
      setEditing(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan brief dan referensi.");
    } finally { pending.current = false; setSaving(false); }
  };
  return (
    <section className="min-w-0 space-y-4 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><FileText className="size-4"/><h3 className="font-medium">Brief & Referensi</h3></div>
        {canEdit && !editing && <Button type="button" variant="outline" size="sm" onClick={start}><Pencil className="mr-1 size-4"/> Edit</Button>}
      </div>
      {editing && canEdit ? (
        <form onSubmit={save} className="space-y-3">
          <label className="block space-y-1 text-sm font-medium">Brief
            <Textarea value={brief} onChange={e=>setBrief(e.target.value)} rows={6} maxLength={20000} disabled={saving} placeholder="Instruksi dan arahan pekerjaan..." />
          </label>
          <label className="block space-y-1 text-sm font-medium">Referensi
            <Textarea value={references} onChange={e=>setReferences(e.target.value)} rows={4} maxLength={41000} disabled={saving} placeholder="https://example.com/reference" />
          </label>
          <p className="text-xs text-muted-foreground">Opsional. Satu URL per baris, maksimal 20 URL.</p>
          {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={()=>{setEditing(false);setError("");}}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button>
          </div>
        </form>
      ) : (
        <div className="min-w-0 space-y-4">
          <div className="space-y-1"><h4 className="text-sm font-medium">Brief</h4><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{task.brief || "Belum ada brief."}</p></div>
          <div className="space-y-2"><h4 className="flex items-center gap-2 text-sm font-medium"><Link2 className="size-4"/> Referensi</h4>
            {links.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada referensi.</p> : <ul className="space-y-2">{links.map((url,i)=><li key={`${i}-${url}`} className="min-w-0 text-sm">{validUrl(url) ? <a className="flex min-w-0 items-start gap-2 underline underline-offset-2" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mt-0.5 size-4 shrink-0"/><span className="min-w-0 [overflow-wrap:anywhere]">{url}</span></a> : <span className="text-muted-foreground">Referensi tidak valid.</span>}</li>)}</ul>}
          </div>
        </div>
      )}
    </section>
  );
}
