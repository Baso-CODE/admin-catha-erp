"use client";

import { Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  taskService,
  type TaskPriority,
  type TaskStatus,
} from "@/app/services/task.service";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TaskQuickCreateProps {
  projectId: string;
  projectName: string;
  status: TaskStatus;
  priority: TaskPriority;
  disabled?: boolean;
  onSuccess: () => void;
}

export function TaskQuickCreate({
  projectId,
  projectName,
  status,
  priority,
  disabled = false,
  onSuccess,
}: TaskQuickCreateProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const lock = useRef(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (lock.current || disabled) return;

    const normalizedTitle = title.trim();

    if (normalizedTitle.length < 2 || normalizedTitle.length > 200) {
      toast.error("Judul task harus memiliki 2 hingga 200 karakter.");

      return;
    }

    if (!projectId) return;

    lock.current = true;
    setSubmitting(true);

    try {
      await taskService.createTask({
        title: normalizedTitle,
        projectId,
        status,
        priority,
      });

      toast.success("Task berhasil dibuat.");

      setTitle("");
      onSuccess();
    } catch (error) {
      toast.error("Gagal membuat task.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  }

  if (!projectId) {
    return (
      <p className="px-3 py-3 text-xs text-muted-foreground">
        Pilih satu project untuk menggunakan Quick Create Task.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-md px-3 py-3 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground disabled:opacity-50">
        <Plus className="size-4" aria-hidden="true" />
        New task
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2 rounded-lg border bg-card p-3">
      <p className="wrap-anywhere text-xs text-muted-foreground">Project: {projectName}</p>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Input
          autoFocus
          aria-label="Judul task baru"
          placeholder="Nama task baru..."
          maxLength={200}
          value={title}
          disabled={submitting || disabled}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !submitting) {
              event.preventDefault();
              setTitle("");
              setOpen(false);
            }
          }}
          className="h-9 min-w-0 flex-1 basis-40"
        />

        <Button
          type="submit"
          size="sm"
          disabled={submitting || disabled || title.trim().length < 2}>
          {submitting ? "Menyimpan..." : "Tambah"}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={submitting}
          aria-label="Tutup Quick Create"
          onClick={() => {
            setTitle("");
            setOpen(false);
          }}>
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
