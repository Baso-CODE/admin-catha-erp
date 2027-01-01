"use client";
import { TaskRecurringIndicator } from "./task-recurring-indicator";
import { TaskDependencyIndicator } from "./task-dependency-indicator";

import type { BulkTaskAction } from "@/app/services/task-bulk.service";
import type { TaskItem } from "@/app/services/task.service";
import { Button } from "@/components/ui/button";
import { DataTableViewport } from "@/components/ui/data-table-viewport";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SavedViewConfig, ColumnSnapshot } from "@/app/services/task-saved-views.service";
import { DeleteTaskDialog } from "./delete-task-dialog";
import { EditTaskModal } from "./edit-task-modal";
import { TaskBulkToolbar } from "./task-bulk-toolbar";
import {
  TaskInlineAssignee,
  type TaskAssigneeOption,
} from "./task-inline-assignee";
import { TaskInlineDate } from "./task-inline-date";
import { TaskInlineProperty } from "./task-inline-property";
import { TaskInlineTitle } from "./task-inline-title";
import { hasPermission, TASK_PERMISSIONS } from "./task-permissions";
import {
  clampColumnWidth,
  COLUMN_META,
  MAX_COLUMN_WIDTH,
  useTaskTablePreferences,
  type TaskColumnId,
} from "./task-table-preferences";
import { TaskTableProperties } from "./task-table-properties";
import type { CustomCatalog } from "@/app/services/task-custom-fields.service";
import { CustomColumnSettings, CustomFieldAddButton, CustomFieldCell, useCustomColumns } from "./task-custom-table";
import type { TaskInlineMutation } from "./use-task-inline-update";

interface TaskTableProps {
  savedColumns?: SavedViewConfig["columns"];
  onSavedColumnChange?: (kind:"builtin"|"custom",value:ColumnSnapshot)=>void;
  onColumnSnapshot?: (columns:SavedViewConfig["columns"])=>void;
  customCatalog?: CustomCatalog | null;
  tasks: TaskItem[];
  permissions: string[];
  assignees: TaskAssigneeOption[];
  mutation: TaskInlineMutation;
  onRefresh: () => void;
  userId: string;
  onFirstPage?: () => void;
  selectionKey: string;
  bulkDisabled: boolean;
  onBulk: (tasks: TaskItem[], action: BulkTaskAction) => Promise<void>;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function ColumnResizeHandle({
  id,
  width,
  disabled,
  onPreview,
  onCommit,
}: {
  id: TaskColumnId;
  width: number;
  disabled: boolean;
  onPreview: (width: number | null) => void;
  onCommit: (width: number) => void;
}) {
  const drag = useRef<{ x: number; width: number; pointerId: number } | null>(
    null,
  );
  const meta = COLUMN_META[id];
  const label = `Ubah lebar kolom ${meta.label}`;
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={meta.min}
      aria-valuemax={MAX_COLUMN_WIDTH}
      aria-valuenow={width}
      aria-valuetext={`${width} piksel`}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      title={`${label} (double click untuk reset)`}
      className="absolute inset-y-0 right-0 z-10 w-2.5 touch-none cursor-col-resize select-none border-r-2 border-transparent hover:border-primary focus-visible:border-primary focus-visible:outline-none"
      onPointerDown={(event) => {
        if (disabled || event.button !== 0 || drag.current) return;
        event.preventDefault();
        event.currentTarget.focus();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, width, pointerId: event.pointerId };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start || start.pointerId !== event.pointerId) return;
        onPreview(clampColumnWidth(id, start.width + event.clientX - start.x));
      }}
      onPointerUp={(event) => {
        const start = drag.current;
        if (!start || start.pointerId !== event.pointerId) return;
        drag.current = null;
        onCommit(clampColumnWidth(id, start.width + event.clientX - start.x));
        onPreview(null);
      }}
      onPointerCancel={() => {
        drag.current = null;
        onPreview(null);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
        onPreview(null);
      }}
      onDoubleClick={() => {
        if (!disabled) onCommit(meta.width);
      }}
      onKeyDown={(event) => {
        if (disabled) return;
        const step = event.shiftKey ? 40 : 10;
        let next: number;
        switch (event.key) {
          case "ArrowLeft":
            next = width - step;
            break;
          case "ArrowRight":
            next = width + step;
            break;
          case "Home":
            next = meta.min;
            break;
          case "End":
            next = MAX_COLUMN_WIDTH;
            break;
          default:
            return;
        }
        event.preventDefault();
        onCommit(clampColumnWidth(id, next));
      }}
    />
  );
}

export function TaskTable({
  savedColumns,onSavedColumnChange,onColumnSnapshot,
  customCatalog,
  tasks,
  permissions,
  assignees,
  mutation,
  onRefresh,
  userId,
  onFirstPage,
  selectionKey,
  bulkDisabled,
  onBulk,
}: TaskTableProps) {
  const controller = useTaskTablePreferences(userId,savedColumns?.builtin,next=>onSavedColumnChange?.("builtin",next));
  const customFields=customCatalog?.fields.filter(f=>!f.archivedAt)??[];
  const customColumns=useCustomColumns(userId,customFields,savedColumns?.custom,next=>onSavedColumnChange?.("custom",next));
  useEffect(()=>{if(controller.ready&&customColumns.ready&&customCatalog)onColumnSnapshot?.({builtin:controller.preferences,custom:customColumns.pref});},[controller.ready,controller.preferences,customColumns.ready,customColumns.pref,customCatalog,onColumnSnapshot]);
  const showAdd=customCatalog?.canManage===true;
  const [compact, setCompact] = useState(false);
  const cellPadding = compact ? "py-1" : "py-3";
  const { preferences, ready, resizeColumn } = controller;
  const [preview, setPreview] = useState<{
    id: TaskColumnId;
    width: number;
  } | null>(null);
  const visible = preferences.order.filter(
    (id) => !preferences.hidden.includes(id),
  );
  const widthOf = (id: TaskColumnId) =>
    preview?.id === id ? preview.width : preferences.widths[id];
  const canUpdate = hasPermission(permissions, TASK_PERMISSIONS.UPDATE);
  const canDelete = hasPermission(permissions, TASK_PERMISSIONS.DELETE);
  const canAssign =
    canUpdate && hasPermission(permissions, TASK_PERMISSIONS.ASSIGN);
  const hasActions = canUpdate || canDelete;
  const { save, updateProperty, getDisplayTask, isUpdating } = mutation;
  const [selection, setSelection] = useState<{ key: string; ids: string[] }>({
    key: "",
    ids: [],
  });
  const canSelect = canUpdate || canDelete;
  const selectionDisabled = bulkDisabled || mutation.hasPending;
  const selectedIds = selection.key === selectionKey ? selection.ids : [];
  const selectedTasks = canSelect
    ? tasks.filter((task) => selectedIds.includes(task.id))
    : [];
  const allSelected = tasks.length > 0 && selectedTasks.length === tasks.length;
  const someSelected = selectedTasks.length > 0 && !allSelected;
  function selectRow(id: string, checked: boolean) {
    if (selectionDisabled || !canSelect) return;
    setSelection((current) => {
      const ids =
        current.key === selectionKey
          ? current.ids.filter((value) =>
              tasks.some((task) => task.id === value),
            )
          : [];
      return {
        key: selectionKey,
        ids: checked
          ? [...new Set([...ids, id])]
          : ids.filter((value) => value !== id),
      };
    });
  }
  const totalWidth = visible.reduce(
    (sum, id) => sum + widthOf(id),
    (hasActions ? 56 : 0) + (canSelect ? 44 : 0) + customColumns.visible.reduce((sum,f)=>sum+customColumns.pref.widths[f.id],0) + (showAdd?130:0),
  );

  function renderCell(
    id: TaskColumnId,
    originalTask: TaskItem,
    task: TaskItem,
    pending: boolean,
  ): ReactNode {
    switch (id) {
      case "title":
        return (
          <>
            <TaskInlineTitle
              task={task}
              permissions={permissions}
              canEdit={canUpdate}
              disabled={pending}
              onSave={(title) => save(originalTask, { title })}
            />
            <p className="ml-6 mt-1 wrap-anywhere text-xs text-muted-foreground">
              {task.taskCode} <TaskRecurringIndicator task={task}/> <TaskDependencyIndicator task={task}/>
            </p>
          </>
        );
      case "status":
      case "priority":
        return (
          <TaskInlineProperty
            task={task}
            property={id}
            canEdit={canUpdate}
            disabled={pending}
            onChange={(property, value) =>
              void updateProperty(originalTask, property, value)
            }
          />
        );
      case "project":
        return (
          <p className="text-muted-foreground">{task.project?.name ?? "—"}</p>
        );
      case "assignee":
        return (
          <TaskInlineAssignee
            task={task}
            options={assignees}
            canEdit={canAssign}
            disabled={pending}
            onChange={(assigneeIds) => void save(originalTask, { assigneeIds })}
          />
        );
      case "startDate":
      case "dueDate":
        return (
          <TaskInlineDate
            task={task}
            property={id}
            canEdit={canUpdate}
            disabled={pending}
            onSave={(value) =>
              save(
                originalTask,
                id === "startDate" ? { startDate: value } : { dueDate: value },
              )
            }
          />
        );
      case "createdAt":
      case "updatedAt":
        return (
          <span className="text-xs text-muted-foreground">
            {formatDate(task[id])}
          </span>
        );
      case "subtasks":
      case "comments":
      case "attachments":
        return (
          <span className="tabular-nums text-muted-foreground">
            {task._count[id]}
          </span>
        );
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-2">
      <TaskTableProperties controller={controller} actions={
        <>
          {customCatalog && <CustomColumnSettings fields={customFields} columns={customColumns} />}
          <Button type="button" variant={compact ? "secondary" : "outline"} size="sm" aria-pressed={compact} onClick={() => setCompact(value => !value)}>
            Compact
          </Button>
        </>
      } />
      {canSelect && selectedTasks.length > 0 && (
        <TaskBulkToolbar
          key={selectionKey}
          selected={selectedTasks}
          assignees={assignees}
          canUpdate={canUpdate}
          canAssign={canAssign}
          canDelete={canDelete}
          disabled={selectionDisabled}
          onClear={() => setSelection({ key: selectionKey, ids: [] })}
          onExecute={onBulk}
        />
      )}
      <div className="w-full min-w-0 max-w-full overflow-hidden rounded-lg border bg-card">
        <DataTableViewport label="Database task" stickyHeader scrollControls>
          <table
            className="table-fixed border-collapse text-sm"
            style={{ width: totalWidth }}>
            <colgroup>
              {canSelect && <col style={{ width: 44 }} />}
              {visible.map((id) => (
                <col key={id} style={{ width: widthOf(id) }} />
              ))}
              {customColumns.visible.map(f=><col key={f.id} style={{width:customColumns.pref.widths[f.id]}}/>)}
              {showAdd&&<col style={{width:130}}/>}
              {hasActions && <col style={{ width: 56 }} />}
            </colgroup>
            <thead className="border-b bg-card">
              <tr className="divide-x">
                {canSelect && (
                  <th scope="col" className="px-2 text-center">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua task pada halaman ini"
                      className="size-4 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                      checked={allSelected}
                      ref={(node) => {
                        if (node) node.indeterminate = someSelected;
                      }}
                      disabled={selectionDisabled || tasks.length === 0}
                      onChange={(event) =>
                        setSelection({
                          key: selectionKey,
                          ids: event.target.checked
                            ? tasks.map((task) => task.id)
                            : [],
                        })
                      }
                    />
                  </th>
                )}
                {visible.map((id) => (
                  <th
                    key={id}
                    scope="col"
                    className="relative px-3 py-3 pr-4 text-left text-xs font-semibold text-foreground">
                    <span
                      className="block truncate"
                      title={COLUMN_META[id].label}>
                      {COLUMN_META[id].label}
                    </span>
                    <ColumnResizeHandle
                      id={id}
                      width={widthOf(id)}
                      disabled={!ready}
                      onPreview={(width) =>
                        setPreview(width === null ? null : { id, width })
                      }
                      onCommit={(width) => resizeColumn(id, width)}
                    />
                  </th>
                ))}
                {customColumns.visible.map(f=><th scope="col" key={f.id} className="px-3 py-3 text-left text-xs font-semibold wrap-anywhere">{f.name}</th>)}
                {showAdd&&<th scope="col"><CustomFieldAddButton catalog={customCatalog??null} disabled={bulkDisabled}/></th>}
                {hasActions && (
                  <th scope="col">
                    <span className="sr-only">Aksi</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {tasks.map((originalTask) => {
                const task = getDisplayTask(originalTask);
                const pending = isUpdating(task.id);
                const isSelected = canSelect && selectedIds.includes(task.id);
                return (
                  <tr
                    key={task.id}
                    aria-busy={pending}
                    className={`divide-x border-b last:border-0 transition-colors hover:bg-muted/40 focus-within:bg-muted/25 ${isSelected ? "bg-primary/10" : ""}`}>
                    {canSelect && (
                      <td className="px-2 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Pilih task ${task.taskCode}: ${task.title}`}
                          className="size-4 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                          checked={isSelected}
                          disabled={selectionDisabled || pending}
                          onChange={(event) =>
                            selectRow(task.id, event.target.checked)
                          }
                        />
                      </td>
                    )}
                    {visible.map((id) => (
                      <td
                        key={id}
                        className={`px-2 ${cellPadding} align-middle [overflow-wrap:anywhere]`}>
                        {renderCell(id, originalTask, task, pending)}
                      </td>
                    ))}
                    {customColumns.visible.map(f=><td key={f.id} className={`px-2 ${cellPadding} align-middle [overflow-wrap:anywhere]`}><CustomFieldCell key={`${task.id}:${f.id}`} field={f} task={originalTask} fields={customFields} disabled={pending||bulkDisabled} canUpdate={canUpdate}/></td>)}
                    {showAdd&&<td/>}
                    {hasActions && (
                      <td className={`px-1 ${cellPadding} text-center`}>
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
                                    onSelect={(event) =>
                                      event.preventDefault()
                                    }>
                                    <Pencil
                                      className="mr-2 size-4"
                                      aria-hidden="true"
                                    />{" "}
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
                                    <Trash2
                                      className="mr-2 size-4"
                                      aria-hidden="true"
                                    />{" "}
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
        </DataTableViewport>
        {tasks.length === 0 && (
          <div role="status" className="space-y-1 border-t p-6 text-center">
            <p className="text-sm font-medium">Task tidak ditemukan</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Coba ubah pencarian atau filter yang digunakan.
            </p>
            {onFirstPage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={onFirstPage}>
                Kembali ke halaman pertama
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
