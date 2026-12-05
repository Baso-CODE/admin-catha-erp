"use client";

import { TaskCommentItem, taskService } from "@/app/services/task.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Check, MessageSquare, Pencil, Reply, Send, Trash2, X } from "lucide-react";
import { FormEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";
import { groupCommentThreads, isCommentTextValid } from "./task-comment-thread-utils";

interface TaskCommentSectionProps {
  taskId: string;
  comments: TaskCommentItem[];
  permissions: string[];
  canCreateComments: boolean;
  onRefresh: () => void;
}

export function TaskCommentSection({ taskId, comments, permissions, canCreateComments, onRefresh }: TaskCommentSectionProps) {
  const [comment, setComment] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const canCreate = canCreateComments && hasPermission(permissions, TASK_PERMISSIONS.COMMENT_CREATE);
  const canUpdate = hasPermission(permissions, TASK_PERMISSIONS.COMMENT_UPDATE);
  const canDelete = hasPermission(permissions, TASK_PERMISSIONS.COMMENT_DELETE);
  const { threads, orphanCount, activeCount } = groupCommentThreads(comments);

  const cancelReply = () => { setReplyTo(null); setReplyText(""); };
  const cancelEdit = () => { setEditingId(null); setEditText(""); };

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
    if (!canCreate || !isCommentTextValid(comment)) return;
    void mutate(() => taskService.createTaskComment(taskId, { comment: comment.trim() }), "Komentar berhasil ditambahkan", () => setComment(""));
  };

  const submitReply = (event: FormEvent<HTMLFormElement>, item: TaskCommentItem) => {
    event.preventDefault();
    if (!canCreate || item.deletedAt || item.parentCommentId || replyTo !== item.id || !isCommentTextValid(replyText)) return;
    void mutate(() => taskService.createTaskComment(taskId, { comment: replyText.trim(), parentCommentId: item.id }), "Balasan berhasil dikirim", cancelReply);
  };

  const renderComment = (item: TaskCommentItem, isReply = false) => {
    const editing = editingId === item.id && !item.deletedAt;
    const allowEdit = canUpdate && item.canUpdate === true && !item.deletedAt;
    const allowDelete = canDelete && item.canDelete === true && !item.deletedAt;
    if (item.deletedAt) return <p className="py-1 text-sm italic text-muted-foreground">Komentar dihapus</p>;
    return (
      <div className="min-w-0 space-y-2">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="break-words text-sm font-medium">{item.user.name}</div>
            <div className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB</div>
          </div>
          {!editing && (allowEdit || allowDelete) && (
            <div className="flex shrink-0 items-center gap-1">
              {allowEdit && <Button type="button" variant="ghost" size="icon" aria-label={isReply ? "Edit balasan" : "Edit komentar"} disabled={pending} onClick={() => { cancelReply(); setEditingId(item.id); setEditText(item.comment); }}><Pencil className="size-4" aria-hidden="true" /></Button>}
              {allowDelete && <Button type="button" variant="ghost" size="icon" aria-label={isReply ? "Hapus balasan" : "Hapus komentar"} disabled={pending} onClick={() => {
                if (!window.confirm(isReply ? "Hapus balasan ini?" : "Hapus komentar ini? Balasan yang ada tetap disimpan.")) return;
                void mutate(() => taskService.deleteTaskComment(item.id), "Komentar berhasil dihapus", () => { if (replyTo === item.id) cancelReply(); if (editingId === item.id) cancelEdit(); });
              }}><Trash2 className="size-4" aria-hidden="true" /></Button>}
            </div>
          )}
        </div>
        {editing ? (
          <div className="space-y-2">
            <Textarea aria-label={isReply ? "Edit isi balasan" : "Edit isi komentar"} value={editText} maxLength={5000} disabled={pending} onChange={event => setEditText(event.target.value)} />
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" size="sm" disabled={pending} onClick={cancelEdit}><X className="mr-1 size-4" />Batal</Button>
              <Button type="button" size="sm" disabled={pending || !allowEdit || !isCommentTextValid(editText)} onClick={() => { if (allowEdit && isCommentTextValid(editText)) void mutate(() => taskService.updateTaskComment(item.id, { comment: editText.trim() }), "Komentar berhasil diperbarui", cancelEdit); }}><Check className="mr-1 size-4" />Simpan</Button>
            </div>
          </div>
        ) : <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">{item.comment}</p>}
        {!isReply && !editing && canCreate && (
          <Button type="button" variant="ghost" size="sm" className="-ml-2 h-7" disabled={pending} aria-expanded={replyTo === item.id} onClick={() => { cancelEdit(); if (replyTo === item.id) cancelReply(); else { setReplyTo(item.id); setReplyText(""); } }}><Reply className="mr-1 size-4" />Balas</Button>
        )}
      </div>
    );
  };

  return (
    <section className="min-w-0 space-y-3">
      <div className="flex items-center gap-2"><MessageSquare className="size-4" /><h3 className="font-medium">Comments</h3><Badge variant="secondary">{activeCount}</Badge></div>
      {canCreate && <form onSubmit={submit} className="space-y-2">
        <Textarea aria-label="Komentar baru" placeholder="Tulis komentar..." maxLength={5000} value={comment} disabled={pending} onChange={event => setComment(event.target.value)} />
        <div className="flex justify-end"><Button type="submit" size="sm" disabled={pending || !isCommentTextValid(comment)}><Send className="mr-2 size-4" />Kirim</Button></div>
      </form>}
      {threads.length === 0 && <p className="text-sm text-muted-foreground">Belum ada komentar.</p>}
      {orphanCount > 0 && <p role="status" className="text-sm text-muted-foreground">Sebagian balasan tidak memiliki komentar induk yang valid. Muat ulang detail task atau hubungi administrator.</p>}
      <div className="space-y-3">
        {threads.map(({ root, replies }) => (
          <div key={root.id} className="min-w-0 rounded-lg border p-3">
            {renderComment(root)}
            {(replies.length > 0 || (replyTo === root.id && !root.deletedAt && canCreate)) && (
              <div className="mt-3 min-w-0 space-y-3 border-l-2 pl-3 sm:ml-2 sm:pl-4">
                {replies.map(item => <div key={item.id} className="min-w-0 border-b pb-3 last:border-b-0 last:pb-0">{renderComment(item, true)}</div>)}
                {replyTo === root.id && !root.deletedAt && canCreate && (
                  <form className="space-y-2" onSubmit={event => submitReply(event, root)}>
                    <Textarea autoFocus aria-label={`Balas komentar ${root.user.name}`} placeholder={`Balas ${root.user.name}...`} value={replyText} maxLength={5000} disabled={pending} onChange={event => setReplyText(event.target.value)} />
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button type="button" variant="outline" size="sm" disabled={pending} onClick={cancelReply}>Batal</Button>
                      <Button type="submit" size="sm" disabled={pending || !isCommentTextValid(replyText)}><Send className="mr-1 size-4" />Kirim Balasan</Button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
