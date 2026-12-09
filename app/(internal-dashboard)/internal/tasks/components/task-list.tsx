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
    <div className="divide-y overflow-hidden rounded-lg border bg-card">
      {tasks.map((originalTask) => {
        const task = getDisplayTask(originalTask);
        const pending = isUpdating(task.id);

        return (
          <div
            key={task.id}
            aria-busy={pending}
            className="flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-muted/20">
            <div className="min-w-0">
              <TaskInlineTitle
                task={task}
                permissions={permissions}
                canEdit={canUpdate}
                disabled={pending}
                onSave={(title) => save(originalTask, { title })}
              />

              <div className="ml-6 mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>{task.taskCode}</span>
                <TaskRecurringIndicator task={task}/> <TaskDependencyIndicator task={task}/>

                <span>{task.project?.name ?? "—"}</span>
              </div>
            </div>

            <div className="ml-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
              <div>
                <p className="px-1 text-[10px] text-muted-foreground">Status</p>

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

              <div>
                <p className="px-1 text-[10px] text-muted-foreground">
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

              <div>
                <p className="px-1 text-[10px] text-muted-foreground">
                  Assignee
                </p>

                <TaskInlineAssignee
                  task={task}
                  options={assignees}
                  canEdit={canAssign}
                  disabled={pending}
                  onChange={(assigneeId) =>
                    void save(originalTask, {
                      assigneeId,
                    })
                  }
                />
              </div>

              <div>
                <p className="px-1 text-[10px] text-muted-foreground">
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

              <div>
                <p className="px-1 text-[10px] text-muted-foreground">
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
