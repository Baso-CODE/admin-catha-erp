"use client";

import { TaskCommentItem, taskService } from "@/app/services/task.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, MessageSquare, Pencil, Reply, Send, Trash2, X } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";
import { groupCommentThreads, isCommentTextValid } from "./task-comment-thread-utils";
import { type CommentDraft, readMentions } from "./comment-mentions";
import { MentionComposer, CommentText } from "./task-mention-composer";

interface TaskCommentSectionProps {
  taskId: string;
  comments: TaskCommentItem[];
  permissions: string[];
  canCreateComments: boolean;
  supportsMentions: boolean;
  onRefresh: () => void;
}
const emptyDraft = (): CommentDraft => ({ text: "", mentions: [] });
function initials(name: string) { return name.trim().split(/\s+/u).slice(0, 2).map(part => Array.from(part)[0] ?? "").join("").toLocaleUpperCase() || "?"; }
function displayTime(value: string) { return new Date(value).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB"; }

export function TaskCommentSection({ taskId, comments, permissions, canCreateComments, supportsMentions, onRefresh }: TaskCommentSectionProps) {
  const [comment, setComment] = useState<CommentDraft>(emptyDraft);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<CommentDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState<CommentDraft>(emptyDraft);
  const [editVersion, setEditVersion] = useState("");
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const canCreate = canCreateComments && hasPermission(permissions, TASK_PERMISSIONS.COMMENT_CREATE);
  const canUpdate = hasPermission(permissions, TASK_PERMISSIONS.COMMENT_UPDATE);
  const canDelete = hasPermission(permissions, TASK_PERMISSIONS.COMMENT_DELETE);
  const { threads, orphanCount, activeCount } = groupCommentThreads(comments);
  const cancelReply = () => { setReplyTo(null); setReplyText(emptyDraft()); };
  const cancelEdit = () => { setEditingId(null); setEditText(emptyDraft()); setEditVersion(""); };

  const mutate = async (action: () => Promise<unknown>, success: string, after: () => void) => {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    try {
      await action();
      after();
      toast.success(success);
      onRefresh();
    } catch (error) {
      toast.error("Gagal menyimpan perubahan komentar", {
        description: error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      lock.current = false;
      setPending(false);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canCreate || !isCommentTextValid(comment.text)) return;
    void mutate(() => taskService.createTaskComment(taskId, { comment: comment.text, ...(supportsMentions && { mentions: comment.mentions }) }), "Komentar berhasil ditambahkan", () => setComment(emptyDraft()));
  };
  const submitReply = (event: FormEvent<HTMLFormElement>, item: TaskCommentItem) => {
    event.preventDefault();
    if (!canCreate || item.deletedAt || item.parentCommentId || replyTo !== item.id || !isCommentTextValid(replyText.text)) return;
    void mutate(() => taskService.createTaskComment(taskId, { comment: replyText.text, ...(supportsMentions && { mentions: replyText.mentions }), parentCommentId: item.id }), "Balasan berhasil dikirim", cancelReply);
  };
  const renderComment = (item: TaskCommentItem, isReply = false) => {
    const editing = editingId === item.id && !item.deletedAt;
    const allowEdit = canUpdate && item.canUpdate === true && !item.deletedAt;
    const allowDelete = canDelete && item.canDelete === true && !item.deletedAt;
    const stale = editing && editVersion !== item.updatedAt;
    if (item.deletedAt) return <p className="py-1 text-sm italic text-muted-foreground">Komentar dihapus</p>;
    return (
      <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
        <div aria-hidden="true" className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">{initials(item.user.name)}</div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="break-words text-sm font-semibold [overflow-wrap:anywhere]">{item.user.name}</div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"><time dateTime={item.createdAt}>{displayTime(item.createdAt)}</time>{Date.parse(item.updatedAt) > Date.parse(item.createdAt) && <span title={displayTime(item.updatedAt)}>· diedit</span>}</div>
            </div>
            {!editing && (allowEdit || allowDelete) && <div className="flex shrink-0 items-center gap-1">
              {allowEdit && <Button type="button" variant="ghost" size="icon" aria-label={isReply ? "Edit balasan" : "Edit komentar"} disabled={pending} className="size-7" onClick={() => { cancelReply(); setEditingId(item.id); setEditVersion(item.updatedAt); setEditText({ text: item.comment, mentions: readMentions(item.comment, item.mentions) }); }}><Pencil className="size-3.5" aria-hidden="true" /></Button>}
              {allowDelete && <Button type="button" variant="ghost" size="icon" aria-label={isReply ? "Hapus balasan" : "Hapus komentar"} disabled={pending} className="size-7" onClick={() => {
                if (!window.confirm(isReply ? "Hapus balasan ini?" : "Hapus komentar ini? Balasan yang ada tetap disimpan.")) return;
                void mutate(() => taskService.deleteTaskComment(item.id), "Komentar berhasil dihapus", () => { if (replyTo === item.id) cancelReply(); if (editingId === item.id) cancelEdit(); });
              }}><Trash2 className="size-3.5" aria-hidden="true" /></Button>}
            </div>}
          </div>
          {editing ? <div className="space-y-2">
            <MentionComposer taskId={taskId} enabled={supportsMentions} label={isReply ? "Edit isi balasan" : "Edit isi komentar"} draft={editText} onChange={setEditText} disabled={pending || stale} autoFocus />
            {stale && <p role="alert" className="text-xs text-destructive">Komentar telah berubah. Salin draft jika perlu, lalu batalkan dan buka ulang.</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" size="sm" disabled={pending} onClick={cancelEdit}><X className="mr-1 size-4" />Batal</Button>
              <Button type="button" size="sm" disabled={pending || stale || !allowEdit || !isCommentTextValid(editText.text)} onClick={() => { if (!stale && allowEdit && isCommentTextValid(editText.text)) void mutate(() => taskService.updateTaskComment(item.id, { comment: editText.text, ...(supportsMentions && { mentions: editText.mentions, expectedUpdatedAt: editVersion }) }), "Komentar berhasil diperbarui", cancelEdit); }}><Check className="mr-1 size-4" />Simpan</Button>
            </div>
          </div> : <CommentText text={item.comment} mentions={item.mentions}/>} 
          {!isReply && !editing && canCreate && <Button type="button" variant="ghost" size="sm" className="-ml-2 h-7 text-muted-foreground" disabled={pending} aria-expanded={replyTo === item.id} onClick={() => { cancelEdit(); if (replyTo === item.id) cancelReply(); else { setReplyTo(item.id); setReplyText(emptyDraft()); } }}><Reply className="mr-1 size-4" />Balas</Button>}
        </div>
      </div>
    );
  };
  return (
    <section aria-label="Discussions" className="min-w-0 space-y-3">
      <div className="flex items-center gap-2"><MessageSquare className="size-4" aria-hidden="true"/><h3 className="font-medium">Discussions</h3><Badge variant="secondary">{activeCount}</Badge></div>
      {!supportsMentions && <p role="status" className="text-xs text-muted-foreground">Backend mention belum tersedia. Perbarui backend sebelum menggunakan mention.</p>}
      {threads.length === 0 && <p className="text-sm text-muted-foreground">Belum ada komentar.</p>}
      {orphanCount > 0 && <p role="status" className="text-sm text-muted-foreground">Sebagian balasan tidak memiliki komentar induk yang valid. Muat ulang detail task atau hubungi administrator.</p>}
      <div className="divide-y">
        {threads.map(({ root, replies }) => <div key={root.id} className="min-w-0 py-3 first:pt-1 last:pb-1">
          {renderComment(root)}
          {(replies.length > 0 || (replyTo === root.id && !root.deletedAt && canCreate)) && <div className="ml-4 mt-3 min-w-0 space-y-3 border-l pl-3 sm:ml-4 sm:pl-5">
            {replies.map(item => <div key={item.id} className="min-w-0">{renderComment(item, true)}</div>)}
            {replyTo === root.id && !root.deletedAt && canCreate && <form className="space-y-2" onSubmit={event => submitReply(event, root)}>
              <MentionComposer taskId={taskId} enabled={supportsMentions} label={`Balas komentar ${root.user.name}`} placeholder={`Balas ${root.user.name}...`} draft={replyText} onChange={setReplyText} disabled={pending} autoFocus />
              <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" size="sm" disabled={pending} onClick={cancelReply}>Batal</Button>
                <Button type="submit" size="sm" disabled={pending || !isCommentTextValid(replyText.text)}><Send className="mr-1 size-4" />Kirim Balasan</Button>
              </div>
            </form>}
          </div>}
        </div>)}
      </div>
      {canCreate && <form onSubmit={submit} className="space-y-2 border-t pt-3">
        <MentionComposer taskId={taskId} enabled={supportsMentions} label="Komentar baru" placeholder={supportsMentions ? "Tulis komentar... Ketik @ untuk menyebut anggota tim." : "Tulis komentar..."} draft={comment} onChange={setComment} disabled={pending}/>
        <div className="flex justify-end"><Button type="submit" size="sm" disabled={pending || !isCommentTextValid(comment.text)}><Send className="mr-2 size-4" />Kirim</Button></div>
      </form>}
    </section>
  );
}
