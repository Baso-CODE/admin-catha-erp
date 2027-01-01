"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  taskService,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
  type UpdateTaskPayload,
} from "@/app/services/task.service";

export type InlineTaskPatch = Pick<
  UpdateTaskPayload,
  "title" | "status" | "priority" | "assigneeId" | "assigneeIds" | "startDate" | "dueDate"
>;

interface UseTaskInlineUpdateOptions {
  canUpdate: boolean;
  canAssign: boolean;
  onRefresh: () => void;
  onCommitted: (task: TaskItem) => void;
}

export function useTaskInlineUpdate({
  canUpdate,
  canAssign,
  onRefresh,
  onCommitted,
}: UseTaskInlineUpdateOptions) {
  const locks = useRef(new Set<string>());

  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  const [optimistic, setOptimistic] = useState<
    Record<string, Partial<TaskItem>>
  >({});

  const save = async (
    task: TaskItem,
    patch: InlineTaskPatch,
  ): Promise<boolean> => {
    if (!canUpdate || locks.current.has(task.id)) {
      return false;
    }

    if ((patch.assigneeId !== undefined||patch.assigneeIds!==undefined) && !canAssign) {
      toast.error("Anda tidak memiliki izin untuk mengubah assignee.");

      return false;
    }

    if (patch.title !== undefined) {
      const title = patch.title.trim();

      if (title.length < 2 || title.length > 200) {
        toast.error("Judul task harus memiliki 2 hingga 200 karakter.");

        return false;
      }

      patch = {
        ...patch,
        title,
      };
    }

    locks.current.add(task.id);

    setPendingIds((current) => new Set(current).add(task.id));

    // Assignment menunggu response server agar
    // assigneeId dan relasi assignee tetap konsisten.
    if (patch.assigneeId === undefined&&patch.assigneeIds===undefined) {
      setOptimistic((current) => ({
        ...current,
        [task.id]: patch,
      }));
    }

    try {
      const updated = await taskService.updateTask(task.id,{...patch,...(patch.assigneeIds!==undefined?{expectedUpdatedAt:task.updatedAt}:{})});

      onCommitted(updated);

      toast.success("Task berhasil diperbarui.");

      return true;
    } catch (error) {
      toast.error("Gagal memperbarui task.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });

      return false;
    } finally {
      locks.current.delete(task.id);

      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(task.id);
        return next;
      });

      setOptimistic((current) => {
        const next = { ...current };
        delete next[task.id];
        return next;
      });

      onRefresh();
    }
  };

  const updateProperty = (
    task: TaskItem,
    property: "status" | "priority",
    value: TaskStatus | TaskPriority,
  ) => {
    if (task[property] === value) {
      return Promise.resolve(true);
    }

    return property === "status"
      ? save(task, {
          status: value as TaskStatus,
        })
      : save(task, {
          priority: value as TaskPriority,
        });
  };

  function getDisplayTask(task: TaskItem): TaskItem {
    return {
      ...task,
      ...optimistic[task.id],
    };
  }

  return {
    save,
    updateProperty,
    getDisplayTask,
    hasPending: pendingIds.size > 0,
    isUpdating: (taskId: string) => pendingIds.has(taskId),
  };
}

export type TaskInlineMutation = ReturnType<typeof useTaskInlineUpdate>;
