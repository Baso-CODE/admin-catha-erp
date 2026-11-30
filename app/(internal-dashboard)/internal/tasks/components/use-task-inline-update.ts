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

import { TASK_PRIORITY_META, TASK_STATUS_META } from "./task-property-badge";

interface UseTaskInlineUpdateOptions {
  canUpdate: boolean;
  onRefresh: () => void;
}

export function useTaskInlineUpdate({
  canUpdate,
  onRefresh,
}: UseTaskInlineUpdateOptions) {
  const locks = useRef(new Set<string>());

  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  const [optimistic, setOptimistic] = useState<
    Record<string, Partial<TaskItem>>
  >({});

  const updateProperty = async (
    task: TaskItem,
    property: "status" | "priority",
    value: TaskStatus | TaskPriority,
  ) => {
    if (!canUpdate || locks.current.has(task.id) || task[property] === value) {
      return;
    }

    let payload: UpdateTaskPayload;

    if (property === "status") {
      if (!Object.prototype.hasOwnProperty.call(TASK_STATUS_META, value)) {
        return;
      }

      payload = {
        status: value as TaskStatus,
      };
    } else {
      if (!Object.prototype.hasOwnProperty.call(TASK_PRIORITY_META, value)) {
        return;
      }

      payload = {
        priority: value as TaskPriority,
      };
    }

    locks.current.add(task.id);

    setPendingIds((current) => new Set(current).add(task.id));

    setOptimistic((current) => ({
      ...current,
      [task.id]: payload,
    }));

    try {
      await taskService.updateTask(task.id, payload);

      toast.success("Task berhasil diperbarui.");

      onRefresh();
    } catch (error) {
      toast.error("Gagal memperbarui task.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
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
    }
  };

  function getDisplayTask(task: TaskItem): TaskItem {
    return {
      ...task,
      ...optimistic[task.id],
    };
  }

  return {
    updateProperty,
    getDisplayTask,
    isUpdating: (taskId: string) => pendingIds.has(taskId),
  };
}
