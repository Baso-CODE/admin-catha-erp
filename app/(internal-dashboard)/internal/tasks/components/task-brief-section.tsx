"use client";

import { useRef, useState, type FormEvent } from "react";
import { ExternalLink, FileText, Link2, Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { taskService, type TaskDetail } from "@/app/services/task.service";
import { Button } from "@/components/ui/button";
import { normalizeBriefDocument, plainToBriefDocument, type BriefNode } from "./brief-document";
import { RichBriefEditor, RichBriefView, richBriefLength } from "./task-rich-brief";
import { TaskBriefHistory } from "./task-brief-history";
import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";

const MAX_BRIEF = 20000;
const MAX_REFERENCES = 20;
const MAX_URL = 2048;

function validUrl(url: string): boolean {
  try {
    if (!/^https?:\/\//i.test(url) || /[\s\\\u0000-\u001f\u007f]/u.test(url) || url.length > MAX_URL) return false;
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol) && !!parsed.hostname && !parsed.username && !parsed.password;
  } catch { return false; }
}

function referenceLabel(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const services = [["instagram.com", "Instagram"], ["facebook.com", "Facebook"], ["tiktok.com", "TikTok"], ["youtube.com", "YouTube"], ["youtu.be", "YouTube"], ["drive.google.com", "Google Drive"], ["docs.google.com", "Google Docs"], ["figma.com", "Figma"], ["canva.com", "Canva"], ["notion.so", "Notion"], ["notion.site", "Notion"]] as const;
    return services.find(([domain]) => host === domain || host.endsWith(`.${domain}`))?.[1] ?? host;
  } catch { return "Referensi"; }
}

export function TaskBriefSection({ task, permissions, onRefresh }: {
  task: TaskDetail;
  permissions: string[];
  onRefresh: () => void;
}) {
  const hasEditPermission = task.canEditBrief === true && hasPermission(permissions, TASK_PERMISSIONS.UPDATE);
  const supportsRichBrief = task.briefDocument !== undefined;
  const [restoringBrief, setRestoringBrief] = useState(false);
  const canEdit = hasEditPermission && supportsRichBrief && !restoringBrief;
  const [editing, setEditing] = useState(false);
  const [editMode, setEditMode] = useState<"both" | "brief" | "references">("both");
  const [initialDocument, setInitialDocument] = useState<BriefNode>(() => plainToBriefDocument(""));
  const [document, setDocument] = useState<BriefNode>(() => plainToBriefDocument(""));
  const [briefDirty, setBriefDirty] = useState(false);
  const [references, setReferences] = useState<string[]>([]);
  const [version, setVersion] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const links = task.referenceUrls ?? [];
  const changedOnServer = editing && version !== task.updatedAt;

  const start = (mode: "both" | "brief" | "references" = "both", append = false) => {
    setEditMode(mode);
    let initial = plainToBriefDocument(task.brief ?? "");
    try { initial = normalizeBriefDocument(task.briefDocument ?? null).document ?? initial; } catch { /* Preserve legacy fallback. */ }
    setInitialDocument(initial);
    setDocument(initial);
    setBriefDirty(false);
    setReferences(append && links.length < MAX_REFERENCES ? [...links, ""] : [...links]);
    setVersion(task.updatedAt);
    setError("");
    setEditing(true);
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit || pending.current || changedOnServer) return;
    const urls = editMode === "brief" ? links : references.map(v => v.trim()).filter(Boolean);
    const referencesDirty = editMode !== "brief" && JSON.stringify(urls) !== JSON.stringify(links);
    if ((briefDirty && richBriefLength(document) > MAX_BRIEF) || (editMode !== "brief" && (urls.length > MAX_REFERENCES || urls.some(url => !validUrl(url))))) {
      setError("Brief maksimal 20.000 karakter. Masukkan maksimal 20 URL HTTP/HTTPS yang valid.");
      return;
    }
    if (editMode !== "brief" && new Set(urls).size !== urls.length) { setError("Referensi tidak boleh duplikat."); return; }
    let normalized: ReturnType<typeof normalizeBriefDocument> | undefined;
    if (briefDirty) {
      try { normalized = normalizeBriefDocument(document); }
      catch (err) { setError(err instanceof Error ? err.message : "Format brief tidak valid."); return; }
    }
    if (!normalized && !referencesDirty) { setEditing(false); return; }
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      await taskService.updateTask(task.id, { ...(normalized && { briefDocument: normalized.document }), ...(referencesDirty && { referenceUrls: urls }), expectedUpdatedAt: version });
      toast.success(editMode === "brief" ? "Brief berhasil disimpan." : editMode === "references" ? "Referensi berhasil disimpan." : "Brief dan referensi berhasil disimpan.");
      setEditing(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan brief dan referensi.");
    } finally { pending.current = false; setSaving(false); }
  };

  return (
    <section aria-label="Brief dan referensi" className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">Brief & Referensi</h3>
        {canEdit && !editing && <Button type="button" variant="outline" size="sm" onClick={()=>start()}><Pencil className="mr-1 size-4" aria-hidden="true"/> Edit</Button>}
      </div>
      {hasEditPermission && !supportsRichBrief && <p role="status" className="text-sm text-muted-foreground">Backend rich brief belum tersedia. Muat ulang setelah backend diperbarui.</p>}
      {hasPermission(permissions, TASK_PERMISSIONS.READ) && <TaskBriefHistory key={task.id} task={task} canRestore={canEdit && !editing && !saving} restoring={restoringBrief} onRestoring={setRestoringBrief} onRefresh={onRefresh}/>}
      {editing && canEdit ? (
        <form onSubmit={save} className="min-w-0 space-y-5">
          {editMode !== "brief" && <fieldset className="min-w-0 space-y-2" disabled={saving}>
            <legend className="mb-2 flex items-center gap-2 text-sm font-medium"><Link2 className="size-4" aria-hidden="true"/> References ({references.length}/{MAX_REFERENCES})</legend>
            {references.map((url, index) => (
              <div key={index} className="flex min-w-0 items-center gap-2">
                <input type="text" inputMode="url" aria-label={`URL referensi ${index + 1}`} value={url} maxLength={MAX_URL} onChange={e=>{ const value=e.target.value; setReferences(old=>old.map((entry,i)=>i===index?value:entry)); }} placeholder="https://example.com/reference" className="min-w-0 flex-1 rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"/>
                <Button type="button" variant="ghost" size="icon" aria-label={`Hapus referensi ${index + 1}`} onClick={()=>setReferences(old=>old.filter((_,i)=>i!==index))}><X className="size-4" aria-hidden="true"/></Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" disabled={references.length>=MAX_REFERENCES || saving} onClick={()=>setReferences(old=>[...old, ""])}><Plus className="mr-1 size-4" aria-hidden="true"/> Tambah referensi</Button>
            <p className="text-xs text-muted-foreground">Opsional. URL HTTP/HTTPS, maksimal 20 link. Baris kosong tidak disimpan.</p>
          </fieldset>}
          {editMode !== "references" && <div className="space-y-2">
            <h4 className="flex items-center gap-2 text-sm font-medium"><FileText className="size-4" aria-hidden="true"/> Brief</h4>
            <RichBriefEditor attachments={task.attachments} initial={initialDocument} disabled={saving || changedOnServer} onChange={value=>{setDocument(value);setBriefDirty(true);}} />
            <p className={`text-right text-xs tabular-nums ${richBriefLength(document)>MAX_BRIEF?"text-destructive":"text-muted-foreground"}`}>{richBriefLength(document).toLocaleString("id-ID")} / 20.000</p>
          </div>}
          {changedOnServer && <p role="alert" className="text-sm text-destructive">Task telah berubah sejak editor dibuka. Salin draft Anda sebelum membatalkan dan membuka editor kembali.</p>}
          {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={()=>{setEditing(false);setError("");}}>Batal</Button>
            <Button type="submit" disabled={saving || changedOnServer || (briefDirty && richBriefLength(document)>MAX_BRIEF)}>{saving ? "Menyimpan..." : "Simpan"}</Button>
          </div>
        </form>
      ) : (
        <div className="min-w-0 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 text-sm font-medium"><Link2 className="size-4" aria-hidden="true"/> References</h4>{canEdit && links.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={()=>start("references")}><Pencil className="size-3.5" aria-hidden="true"/> Edit referensi</Button>}</div>
            {links.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada referensi.</p> : <ul className="space-y-1.5">{links.map((url,i)=><li key={`${i}-${url}`} className="min-w-0 text-sm">{validUrl(url) ? <a className="flex min-w-0 items-center gap-3 rounded-md border px-3 py-2 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href={url} target="_blank" rel="noopener noreferrer"><Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true"/><span className="min-w-0 flex-1"><span className="block break-words font-medium [overflow-wrap:anywhere]">{referenceLabel(url)}</span><span className="block break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">{url}</span></span><ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden="true"/></a> : <span className="text-muted-foreground">Referensi tidak valid.</span>}</li>)}</ul>}
            {canEdit && links.length<MAX_REFERENCES && <Button type="button" variant="ghost" size="sm" className="-ml-2" onClick={()=>start("references", true)}><Plus className="mr-1 size-4" aria-hidden="true"/> Tambah referensi</Button>}
          </div>
          <div className="min-w-0 space-y-2 border-t pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 text-sm font-medium"><FileText className="size-4" aria-hidden="true"/> Brief</h4>{canEdit && task.brief && <Button type="button" variant="ghost" size="sm" onClick={()=>start("brief")}><Pencil className="size-3.5" aria-hidden="true"/> Edit brief</Button>}</div>
            {task.brief ? <RichBriefView attachments={task.attachments} document={task.briefDocument} fallback={task.brief}/> : <p className="text-sm text-muted-foreground">Belum ada brief.</p>}
            {canEdit && !task.brief && <Button type="button" variant="ghost" size="sm" className="-ml-2" onClick={()=>start("brief")}><Plus className="mr-1 size-4" aria-hidden="true"/> Tambah brief</Button>}
          </div>
        </div>
      )}
    </section>
  );
}
