"use client";

import type { TaskItem } from "@/app/services/task.service";
import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { DeleteTaskDialog } from "./delete-task-dialog";
import { EditTaskModal } from "./edit-task-modal";
import { TaskInlineProperty } from "./task-inline-property";
import { TaskInlineMutation } from "./use-task-inline-update";

import { TaskAssigneeOption, TaskInlineAssignee } from "./task-inline-assignee";
import { TaskInlineDate } from "./task-inline-date";
import { TaskInlineTitle } from "./task-inline-title";
import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";

interface TaskTableProps {
  tasks: TaskItem[];
  permissions: string[];
  assignees: TaskAssigneeOption[];
  mutation: TaskInlineMutation;
  onRefresh: () => void;
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function TaskTable({
  tasks,
  permissions,
  assignees,
  mutation,
  onRefresh,
}: TaskTableProps) {
  const canUpdate = hasPermission(permissions, TASK_PERMISSIONS.UPDATE);

  const canDelete = hasPermission(permissions, TASK_PERMISSIONS.DELETE);

  const hasActions = canUpdate || canDelete;

  const { save, updateProperty, getDisplayTask, isUpdating } = mutation;

  const canAssign =
    canUpdate && hasPermission(permissions, TASK_PERMISSIONS.ASSIGN);
  if (!tasks.length) {
    return (
      <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">
        Belum ada task.
      </div>
    );
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-300 border-collapse text-sm">
          <thead className="border-b bg-muted/30">
            <tr className="divide-x">
              {[
                "Task Name",
                "Status",
                "Priority",
                "Project",
                "Assignee",
                "Start Date",
                "Due Date",
              ].map((label) => (
                <th
                  key={label}
                  scope="col"
                  className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium text-muted-foreground">
                  {label}
                </th>
              ))}

              {hasActions && (
                <th scope="col" className="w-12">
                  <span className="sr-only">Aksi</span>
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {tasks.map((originalTask) => {
              const task = getDisplayTask(originalTask);
              const pending = isUpdating(task.id);

              return (
                <tr
                  key={task.id}
                  aria-busy={pending}
                  className="divide-x border-b last:border-0 transition-colors hover:bg-muted/20">
                  <td className="min-w-64 px-3 py-2.5">
                    <TaskInlineTitle
                      task={task}
                      permissions={permissions}
                      canEdit={canUpdate}
                      disabled={pending}
                      onSave={(title) => save(originalTask, { title })}
                    />

                    <p className="ml-6 mt-1 text-xs text-muted-foreground">
                      {task.taskCode}
                    </p>
                  </td>

                  <td className="w-44 px-2 py-1.5">
                    <TaskInlineProperty
                      task={task}
                      property="status"
                      canEdit={canUpdate}
                      disabled={pending}
                      onChange={(property, value) =>
                        void updateProperty(originalTask, property, value)
                      }
                    />
                  </td>

                  <td className="w-32 px-2 py-1.5">
                    <TaskInlineProperty
                      task={task}
                      property="priority"
                      canEdit={canUpdate}
                      disabled={pending}
                      onChange={(property, value) =>
                        void updateProperty(originalTask, property, value)
                      }
                    />
                  </td>

                  <td className="min-w-40 max-w-64 px-3 py-2.5">
                    <p className="break-words text-muted-foreground">
                      {task.project?.name ?? "—"}
                    </p>
                  </td>

                  <td className="min-w-40 px-2 py-1.5">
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
                  </td>

                  <td className="min-w-36 px-2 py-1.5">
                    <TaskInlineDate
                      task={task}
                      property="startDate"
                      canEdit={canUpdate}
                      disabled={pending}
                      onSave={(startDate) => save(originalTask, { startDate })}
                    />
                  </td>

                  <td className="min-w-36 px-2 py-1.5">
                    <TaskInlineDate
                      task={task}
                      property="dueDate"
                      canEdit={canUpdate}
                      disabled={pending}
                      onSave={(dueDate) => save(originalTask, { dueDate })}
                    />
                  </td>

                  {hasActions && (
                    <td className="px-1 py-2 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={pending}
                            aria-label={`Buka aksi task ${task.title}`}>
                            <MoreHorizontal
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="end" className="min-w-44">
                          {canUpdate && (
                            <EditTaskModal
                              task={originalTask}
                              onSuccess={onRefresh}
                              trigger={
                                <DropdownMenuItem
                                  onSelect={(event) => event.preventDefault()}>
                                  <Pencil className="mr-2 size-4" />
                                  Edit Task
                                </DropdownMenuItem>
                              }
                            />
                          )}

                          {canDelete && (
                            <DeleteTaskDialog
                              task={originalTask}
                              onSuccess={onRefresh}
                              trigger={
                                <DropdownMenuItem
                                  onSelect={(event) => event.preventDefault()}
                                  className="text-destructive focus:text-destructive">
                                  <Trash2 className="mr-2 size-4" />
                                  Hapus Task
                                </DropdownMenuItem>
                              }
                            />
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
