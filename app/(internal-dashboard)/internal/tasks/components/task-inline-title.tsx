"use client";

import { Check, FileText, Pencil, X } from "lucide-react";
import { useState } from "react";

import type { TaskItem } from "@/app/services/task.service";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { TaskDetailModal } from "./task-detail-modal";
import { TaskUnreadIndicator } from "./task-unread-indicator";

interface TaskInlineTitleProps {
  task: TaskItem;
  permissions: string[];
  canEdit: boolean;
  disabled: boolean;
  onSave: (title: string) => Promise<boolean>;
}

export function TaskInlineTitle({
  task,
  permissions,
  canEdit,
  disabled,
  onSave,
}: TaskInlineTitleProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  const titleError = draft.trim().length < 2 || draft.trim().length > 200;

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();

    if (disabled || titleError) return;

    const title = draft.trim();

    if (title === task.title) {
      setEditing(false);
      return;
    }

    const success = await onSave(title);

    if (success) {
      setEditing(false);
    }
  }

  if (editing && canEdit) {
    return (
      <form data-catha-task-read-block="" onSubmit={handleSave} className="flex min-w-0 items-center gap-1">
        <TaskUnreadIndicator count={task.unreadNotificationCount} />
        <Input
          autoFocus
          aria-label={`Edit judul ${task.taskCode}`}
          aria-invalid={titleError}
          value={draft}
          maxLength={200}
          disabled={disabled}
          className="h-8 min-w-28"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !disabled) {
              event.preventDefault();
              setEditing(false);
            }
          }}
        />

        <Button
          type="submit"
          variant="ghost"
          size="icon"
          disabled={disabled || titleError}
          aria-label="Simpan judul task"
          className="size-8 shrink-0">
          <Check className="size-4" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          aria-label="Batalkan rename task"
          className="size-8 shrink-0"
          onClick={() => setEditing(false)}>
          <X className="size-4" aria-hidden="true" />
        </Button>
      </form>
    );
  }

  return (
    <div className="group flex min-w-0 items-center gap-1">
      <TaskDetailModal
        taskId={task.id}
        permissions={permissions}
        trigger={
          <button
            type="button"
            disabled={disabled}
            className="flex min-w-0 flex-1 items-start gap-2 text-left text-sm font-medium hover:underline">
            <FileText
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />

            <TaskUnreadIndicator count={task.unreadNotificationCount} />
            <span className="min-w-0 break-words">{task.title}</span>
          </button>
        }
      />

      {canEdit && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          aria-label={`Rename task ${task.title}`}
          title="Rename task"
          className="size-7 shrink-0 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
          onClick={() => {
            setDraft(task.title);
            setEditing(true);
          }}>
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
