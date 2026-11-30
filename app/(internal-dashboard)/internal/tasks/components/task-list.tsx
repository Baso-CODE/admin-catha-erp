"use client";

import type { TaskItem } from "@/app/services/task.service";

import { CalendarDays, FileText, UserRound } from "lucide-react";

import { TaskDetailModal } from "./task-detail-modal";
import { TaskInlineProperty } from "./task-inline-property";
import { useTaskInlineUpdate } from "./use-task-inline-update";

import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";

interface TaskListProps {
  tasks: TaskItem[];
  permissions: string[];
  onRefresh: () => void;
}

export function TaskList({ tasks, permissions, onRefresh }: TaskListProps) {
  const canUpdate = hasPermission(permissions, TASK_PERMISSIONS.UPDATE);

  const { updateProperty, getDisplayTask, isUpdating } = useTaskInlineUpdate({
    canUpdate,
    onRefresh,
  });

  return (
    <div className="divide-y overflow-hidden rounded-lg border bg-card">
      {tasks.map((originalTask) => {
        const task = getDisplayTask(originalTask);
        const pending = isUpdating(task.id);

        return (
          <div
            key={task.id}
            aria-busy={pending}
            className="flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-muted/20 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <TaskDetailModal
                taskId={task.id}
                permissions={permissions}
                trigger={
                  <button
                    type="button"
                    className="flex items-center gap-2 text-left text-sm font-medium hover:underline">
                    <FileText
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />

                    <span className="break-words">{task.title}</span>
                  </button>
                }
              />

              <div className="ml-6 mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{task.taskCode}</span>
                <span>{task.project?.name ?? "—"}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <TaskInlineProperty
                task={task}
                property="status"
                canEdit={canUpdate}
                disabled={pending}
                onChange={(property, value) =>
                  void updateProperty(originalTask, property, value)
                }
              />

              <TaskInlineProperty
                task={task}
                property="priority"
                canEdit={canUpdate}
                disabled={pending}
                onChange={(property, value) =>
                  void updateProperty(originalTask, property, value)
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground lg:w-60">
              <div className="flex items-center gap-1.5">
                <UserRound className="size-3.5" aria-hidden="true" />

                <span>{task.assignee?.name ?? "Unassigned"}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5" aria-hidden="true" />

                <span>
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString("id-ID", {
                        timeZone: "Asia/Jakarta",
                      })
                    : "—"}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
