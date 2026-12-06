"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AtSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { taskService, type TaskMentionOption } from "@/app/services/task.service";
import { applyMentionEdit, insertMention, mentionQuery, readMentions, reconcileMentionText, MAX_COMMENT_LENGTH, MAX_MENTIONS, type CommentDraft } from "./comment-mentions";

export function MentionComposer({ taskId, draft, onChange, label, placeholder, disabled, autoFocus, enabled }: {
  taskId: string; draft: CommentDraft; onChange: (next: CommentDraft) => void;
  label: string; placeholder?: string; disabled?: boolean; autoFocus?: boolean; enabled: boolean;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  const [caret, setCaret] = useState(draft.text.length);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [results, setResults] = useState<{ key: string; options: TaskMentionOption[]; error: boolean } | null>(null);
  const [active, setActive] = useState(0);
  const range = enabled && focused && !dismissed && !disabled ? mentionQuery(draft, caret) : null;
  const query = range?.query.trim() ?? null;
  const requestKey = query === null ? null : `${taskId}:${query}`;
  const options = requestKey && results?.key === requestKey ? results.options : [];
  const loading = requestKey !== null && results?.key !== requestKey;
  const failed = !!requestKey && results?.key === requestKey && results.error;
  const selected = Math.min(active, Math.max(0, options.length - 1));
  useEffect(() => {
    if (query === null || requestKey === null) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void taskService.getTaskMentionOptions(taskId, query, controller.signal).then(options => {
        if (!controller.signal.aborted) { setResults({ key: requestKey, options, error: false }); setActive(0); }
      }).catch(() => {
        if (!controller.signal.aborted) setResults({ key: requestKey, options: [], error: true });
      });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [taskId, query, requestKey]);
  function focusAt(position: number) {
    setCaret(position);
    requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(position, position); });
  }
  function choose(user: TaskMentionOption) {
    if (!range || disabled) return;
    const next = insertMention(draft, range, user);
    if (next === draft) { setDismissed(true); return; }
    onChange(next);
    const end = range.start + 1 + user.name.length;
    setDismissed(true);
    focusAt(end + (next.text[end] === " " ? 1 : 0));
  }
  function addAt() {
    if (!enabled || disabled || draft.mentions.length >= MAX_MENTIONS) return;
    const start = input.current?.selectionStart ?? draft.text.length;
    const end = input.current?.selectionEnd ?? start;
    const prefix = start && !/[\s([{]/u.test(draft.text[start - 1]) ? " " : "";
    if (draft.text.length - (end - start) + prefix.length + 1 > MAX_COMMENT_LENGTH) return;
    onChange(applyMentionEdit(draft, start, end, prefix + "@"));
    setDismissed(false); setFocused(true); focusAt(start + prefix.length + 1);
  }
  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!range || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setDismissed(true); }
    if (!options.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setActive((selected + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length); }
    if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); choose(options[selected]); }
  }
  return (
    <div className="min-w-0 space-y-1.5">
      <Textarea ref={input} aria-label={label} aria-describedby={`${listId}-hint`} aria-autocomplete="list" aria-controls={range ? listId : undefined} aria-activedescendant={range && options.length ? `${listId}-${selected}` : undefined} value={draft.text} placeholder={placeholder} disabled={disabled} autoFocus={autoFocus} maxLength={MAX_COMMENT_LENGTH} rows={3} onFocus={e => { setFocused(true); setCaret(e.currentTarget.selectionStart); }} onBlur={() => setFocused(false)} onSelect={e => { const el = e.currentTarget; setCaret(el.selectionStart === el.selectionEnd ? el.selectionStart : -1); }} onChange={e => { const el = e.currentTarget; onChange(reconcileMentionText(draft, el.value)); setCaret(el.selectionStart); setDismissed(false); setActive(0); }} onKeyDown={keyDown}/>
      {range && <div className="rounded-md border bg-popover p-1 text-popover-foreground shadow-sm">
        <p className="px-2 py-1 text-xs text-muted-foreground" role="status">{loading ? "Mencari user..." : failed ? "Gagal mencari user. Ketik ulang untuk mencoba lagi." : options.length ? "Pilih user yang memiliki akses task" : "Tidak ada user yang sesuai."}</p>
        <div id={listId} role="listbox" aria-label="User untuk mention" className="max-h-52 overflow-y-auto">
          {options.map((user, i) => <button type="button" role="option" tabIndex={-1} id={`${listId}-${i}`} aria-selected={i === selected} key={user.id} className={`block w-full min-w-0 rounded px-2 py-1.5 text-left text-sm ${i === selected ? "bg-accent text-accent-foreground" : "hover:bg-accent/50"}`} onMouseDown={e=>e.preventDefault()} onPointerDown={e=>e.preventDefault()} onClick={()=>choose(user)}><span className="block break-words font-medium [overflow-wrap:anywhere]">{user.name}</span><span className="block break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">{user.email}</span></button>)}
        </div>
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {enabled && <Button type="button" variant="ghost" size="sm" disabled={disabled || draft.mentions.length >= MAX_MENTIONS} onClick={addAt} className="h-7 px-2"><AtSign className="size-3.5" aria-hidden="true"/> Mention</Button>}
        <p id={`${listId}-hint`} className="text-xs text-muted-foreground">{enabled && `${draft.mentions.length}/${MAX_MENTIONS} mention · `}{draft.text.length}/{MAX_COMMENT_LENGTH}</p>
      </div>
      {!!draft.mentions.length && <div className="flex flex-wrap gap-1" aria-label="Mention yang dipilih">{draft.mentions.map(m=><span key={`${m.start}-${m.userId}`} className="max-w-full break-words rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary [overflow-wrap:anywhere]">@{m.label}</span>)}</div>}
    </div>
  );
}
export function CommentText({ text, mentions }: { text: string; mentions?: unknown }) {
  const ranges = readMentions(text, mentions);
  let start = 0;
  const parts = ranges.flatMap(m => {
    const before = text.slice(start, m.start);
    start = m.end;
    return [<span key={`text-${m.start}`}>{before}</span>, <span key={`mention-${m.start}`} className="rounded bg-primary/10 px-0.5 font-medium text-primary">{text.slice(m.start, m.end)}</span>];
  });
  return <p className="whitespace-pre-wrap break-words text-sm text-foreground [overflow-wrap:anywhere]">{parts}{text.slice(start)}</p>;
}
