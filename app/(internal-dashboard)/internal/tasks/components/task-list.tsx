"use client";
import { TaskRecurringIndicator } from "./task-recurring-indicator";
import { TaskDependencyIndicator } from "./task-dependency-indicator";

import type { TaskItem } from "@/app/services/task.service";

import { TaskInlineTitle } from "./task-inline-title";

import {
  TaskInlineAssignee,
  type TaskAssigneeOption,
} from "./task-inline-assignee";

import { TaskInlineDate } from "./task-inline-date";
import { TaskInlineProperty } from "./task-inline-property";

import type { TaskInlineMutation } from "./use-task-inline-update";

import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";

interface TaskListProps {
  tasks: TaskItem[];
  permissions: string[];
  assignees: TaskAssigneeOption[];
  mutation: TaskInlineMutation;
}

export function TaskList({
  tasks,
  permissions,
  assignees,
  mutation,
}: TaskListProps) {
  const canUpdate = hasPermission(permissions, TASK_PERMISSIONS.UPDATE);

  const canAssign =
    canUpdate && hasPermission(permissions, TASK_PERMISSIONS.ASSIGN);

  const { save, updateProperty, getDisplayTask, isUpdating } = mutation;

  return (
    <div className="min-w-0 space-y-3">
      {tasks.map((originalTask) => {
        const task = getDisplayTask(originalTask);
        const pending = isUpdating(task.id);

        return (
          <div
            key={task.id}
            aria-busy={pending}
            className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-primary/40 sm:p-4">
            <div className="min-w-0">
              <TaskInlineTitle
                task={task}
                permissions={permissions}
                canEdit={canUpdate}
                disabled={pending}
                onSave={(title) => save(originalTask, { title })}
              />

              <div className="mt-2 flex min-w-0 flex-wrap gap-x-3 gap-y-1 wrap-anywhere text-xs text-muted-foreground sm:ml-6">
                <span>{task.taskCode}</span>
                <TaskRecurringIndicator task={task}/> <TaskDependencyIndicator task={task}/>

                <span>{task.project?.name ?? "—"}</span>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-2 border-t pt-3 sm:ml-6">
              <div className="min-w-0 rounded-lg bg-muted/25 p-2 [&_[data-slot=select-trigger]]:min-w-0">
                <p className="px-1 text-xs text-muted-foreground">Status</p>

                <TaskInlineProperty
                  task={task}
                  property="status"
                  canEdit={canUpdate}
                  disabled={pending}
                  onChange={(property, value) =>
                    void updateProperty(originalTask, property, value)
                  }
                />
              </div>

              <div className="min-w-0 rounded-lg bg-muted/25 p-2 [&_[data-slot=select-trigger]]:min-w-0">
                <p className="px-1 text-xs text-muted-foreground">
                  Priority
                </p>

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

              <div className="min-w-0 rounded-lg bg-muted/25 p-2 [&_[data-slot=select-trigger]]:min-w-0">
                <p className="px-1 text-xs text-muted-foreground">
                  Assignee
                </p>

                <TaskInlineAssignee
                  task={task}
                  options={assignees}
                  canEdit={canAssign}
                  disabled={pending}
                  onChange={(assigneeIds) =>
                    void save(originalTask, {
                      assigneeIds,
                    })
                  }
                />
              </div>

              <div className="min-w-0 rounded-lg bg-muted/25 p-2 [&_[data-slot=select-trigger]]:min-w-0">
                <p className="px-1 text-xs text-muted-foreground">
                  Start Date
                </p>

                <TaskInlineDate
                  task={task}
                  property="startDate"
                  canEdit={canUpdate}
                  disabled={pending}
                  onSave={(startDate) =>
                    save(originalTask, {
                      startDate,
                    })
                  }
                />
              </div>

              <div className="min-w-0 rounded-lg bg-muted/25 p-2 [&_[data-slot=select-trigger]]:min-w-0">
                <p className="px-1 text-xs text-muted-foreground">
                  Due Date
                </p>

                <TaskInlineDate
                  task={task}
                  property="dueDate"
                  canEdit={canUpdate}
                  disabled={pending}
                  onSave={(dueDate) =>
                    save(originalTask, {
                      dueDate,
                    })
                  }
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
