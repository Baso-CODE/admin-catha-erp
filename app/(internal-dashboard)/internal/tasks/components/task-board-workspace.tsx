"use client";
import {taskAssigneeLabel} from "@/app/services/task-assignees";
import { TaskRecurringIndicator } from "./task-recurring-indicator";
import { TaskDependencyIndicator } from "./task-dependency-indicator";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";

import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import {
  taskService,
  type MoveTaskPayload,
  type TaskItem,
  type TaskListResponse,
  type TaskQuery,
  type TaskStatus,
} from "@/app/services/task.service";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { TaskDetailModal } from "./task-detail-modal";
import { TaskUnreadIndicator } from "./task-unread-indicator";

import { TASK_STATUS_META, TaskPriorityBadge } from "./task-property-badge";

import type { TaskToolbarFilters } from "./task-toolbar";

const BOARD_PAGE_SIZE = 20;

const STATUSES = Object.keys(TASK_STATUS_META) as TaskStatus[];

interface BoardProps {
  filters: TaskToolbarFilters;
  search: string;
  permissions: string[];
  refreshKey: number;
  disabled?: boolean;
  onRefresh: () => void;
}

type MoveHandler = (task: TaskItem, payload: MoveTaskPayload) => Promise<void>;

interface BoardCardProps {
  task: TaskItem;
  permissions: string[];
  canManage: boolean;
  onMove: MoveHandler;
}

function BoardCard({ task, permissions, canManage, onMove }: BoardCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: !canManage,
    data: {
      type: "task",
      task,
    },
  });

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`min-w-0 rounded-lg border bg-card p-3 shadow-xs ${
        isDragging ? "relative z-50 opacity-60" : ""
      }`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] text-muted-foreground">{task.taskCode} <TaskRecurringIndicator task={task}/> <TaskDependencyIndicator task={task}/></p>

          <TaskDetailModal
            taskId={task.id}
            permissions={permissions}
            trigger={
              <button
                type="button"
                className="mt-1 flex w-full min-w-0 items-start gap-1.5 text-left text-sm font-medium hover:underline">
                <TaskUnreadIndicator count={task.unreadNotificationCount} />
                <span className="min-w-0 break-words">{task.title}</span>
              </button>
            }
          />
        </div>

        {canManage && (
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Pindahkan task ${task.title}`}
            className="touch-none cursor-grab rounded-md p-2 text-muted-foreground hover:bg-muted active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <GripVertical className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <p className="mt-2 wrap-anywhere text-xs text-muted-foreground">
        {task.project?.name ?? "—"}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <TaskPriorityBadge priority={task.priority} />

        {task._count.subtasks > 0 && (
          <Badge variant="secondary">{task._count.subtasks} subtasks</Badge>
        )}
      </div>

      <div className="mt-3 space-y-2 border-t pt-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <UserRound className="size-3.5" aria-hidden="true" />

          <span className="truncate">
            {taskAssigneeLabel(task)}
          </span>
        </div>

        {task.dueDate && (
          <div className="flex items-center gap-2">
            <CalendarDays className="size-3.5" aria-hidden="true" />

            {new Date(task.dueDate).toLocaleDateString("id-ID", {
              timeZone: "Asia/Jakarta",
            })}
          </div>
        )}
      </div>

      {permissions.includes("task.manage") && (
        <div className="mt-3">
          <Select
            value={task.status}
            disabled={!canManage}
            onValueChange={(value) => {
              if (value !== task.status) {
                void onMove(task, {
                  status: value as TaskStatus,
                });
              }
            }}>
            <SelectTrigger
              aria-label={`Pindahkan status ${task.title}`}
              className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              {STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {TASK_STATUS_META[status].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </article>
  );
}

interface BoardColumnProps {
  status: TaskStatus;
  baseQuery: TaskQuery;
  permissions: string[];
  refreshKey: number;
  canManage: boolean;
  onMove: MoveHandler;
}

function BoardColumn({
  status,
  baseQuery,
  permissions,
  refreshKey,
  canManage,
  onMove,
}: BoardColumnProps) {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);

  const [result, setResult] = useState<{
    key: string;
    data: TaskListResponse | null;
    error: string | null;
  } | null>(null);

  const requestKey = JSON.stringify([
    baseQuery,
    status,
    page,
    refreshKey,
    retry,
  ]);

  const loading = result?.key !== requestKey;

  const data = loading ? null : result?.data;
  const error = loading ? null : result?.error;

  const tasks = data?.data ?? [];

  const totalPages = Math.max(data?.meta.totalPages ?? 1, 1);

  const { setNodeRef, isOver } = useDroppable({
    id: `column:${status}`,

    disabled: !canManage || loading || !!error,

    data: {
      type: "column",
      status,
    },
  });

  useEffect(() => {
    let active = true;

    taskService
      .getTasks({
        ...baseQuery,
        status,
        page,
        limit: BOARD_PAGE_SIZE,
        sortBy: "position",
        sortOrder: "asc",
      })
      .then((response) => {
        if (!active) return;

        const lastPage = Math.max(response.meta.totalPages, 1);

        if (page > lastPage) {
          setPage(lastPage);
          return;
        }

        setResult({
          key: requestKey,
          data: response,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;

        setResult({
          key: requestKey,
          data: null,
          error: error instanceof Error ? error.message : "Gagal memuat kolom.",
        });
      });

    return () => {
      active = false;
    };
  }, [requestKey, baseQuery, status, page]);

  const meta = TASK_STATUS_META[status];

  return (
    <section
      className="flex min-h-[420px] w-[min(17rem,85vw)] max-w-full shrink-0 flex-col rounded-xl border bg-muted/30 sm:w-72"
      aria-label={`Kolom ${meta.label}`}
      aria-busy={loading}>
      <div
        ref={setNodeRef}
        className={`rounded-t-xl border-b p-3 ${
          isOver && canManage ? "bg-primary/15" : ""
        }`}>
        <div className="flex items-center gap-2">
          <span
            className={`size-2 rounded-full ${meta.dot}`}
            aria-hidden="true"
          />

          <h3 className="text-sm font-semibold">{meta.label}</h3>

          <Badge variant="secondary" className="ml-auto tabular-nums">
            {data?.meta.total ?? "—"}
          </Badge>
        </div>

        {canManage && (
          <p className="mt-2 text-[10px] text-muted-foreground">
            Drop pada header untuk pindah ke akhir.
          </p>
        )}
      </div>

      <div className="flex-1 space-y-3 p-3">
        {loading ? (
          Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-lg bg-muted"
            />
          ))
        ) : error ? (
          <div
            role="alert"
            className="space-y-3 rounded-lg border p-4 text-center">
            <p className="text-xs text-destructive">{error}</p>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setRetry((value) => value + 1)}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <SortableContext
            items={tasks.map((task) => task.id)}
            strategy={verticalListSortingStrategy}>
            {tasks.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                Belum ada task.
              </p>
            ) : (
              tasks.map((task) => (
                <BoardCard
                  key={task.id}
                  task={task}
                  permissions={permissions}
                  canManage={canManage}
                  onMove={onMove}
                />
              ))
            )}
          </SortableContext>
        )}
      </div>

      {data && totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 border-t p-3">
          <Button
            variant="outline"
            size="icon"
            className="size-7"
            disabled={page <= 1}
            aria-label={`Halaman sebelumnya ${meta.label}`}
            onClick={() => setPage((value) => value - 1)}>
            <ChevronLeft className="size-4" />
          </Button>

          <p className="text-xs text-muted-foreground">
            {page} / {totalPages}
          </p>

          <Button
            variant="outline"
            size="icon"
            className="size-7"
            disabled={page >= totalPages}
            aria-label={`Halaman berikutnya ${meta.label}`}
            onClick={() => setPage((value) => value + 1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </section>
  );
}

export function TaskBoardWorkspace({
  filters,
  search,
  permissions,
  refreshKey,
  disabled = false,
  onRefresh,
}: BoardProps) {
  const lock = useRef(false);
  const [moving, setMoving] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const canManage = !disabled && !moving && permissions.includes("task.manage");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),

    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const baseQuery = useStableBoardQuery(filters, search);

  const visibleStatuses =
    filters.status === "ALL"
      ? STATUSES
      : STATUSES.filter((status) => status === filters.status);

  async function moveTask(task: TaskItem, payload: MoveTaskPayload) {
    if (!canManage || lock.current) return;

    lock.current = true;
    setMoving(true);

    try {
      await taskService.moveTask(task.id, payload);

      toast.success("Task berhasil dipindahkan.");
    } catch (error) {
      toast.error("Gagal memindahkan task.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      lock.current = false;
      setMoving(false);
      onRefresh();
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    if (!canManage || !event.over) return;

    const source = event.active.data.current;

    const target = event.over.data.current;

    if (source?.type !== "task") return;

    const activeTask = source.task as TaskItem;

    if (target?.type === "column") {
      await moveTask(activeTask, {
        status: target.status as TaskStatus,
      });

      return;
    }

    if (target?.type !== "task") return;

    const targetTask = target.task as TaskItem;

    if (activeTask.id === targetTask.id) return;

    if (activeTask.projectId !== targetTask.projectId) {
      toast.error(
        "Reorder harus dalam project yang sama. Gunakan header kolom untuk pindah status.",
      );

      return;
    }

    const movingDown =
      activeTask.status === targetTask.status &&
      activeTask.position < targetTask.position;

    await moveTask(activeTask, {
      status: targetTask.status,

      ...(movingDown
        ? {
            beforeTaskId: targetTask.id,
          }
        : {
            afterTaskId: targetTask.id,
          }),
    });
  }

  return (
    <div className="min-w-0 space-y-3" data-catha-task-read-block={moving || dragActive ? "" : undefined}>
      <p className="text-xs text-muted-foreground">
        {moving
          ? "Menyimpan perubahan Board..."
          : !permissions.includes("task.manage")
            ? "Board dalam mode read-only."
            : "Geser task dalam project yang sama untuk mengatur posisi. Drop pada header kolom untuk memindahkan task ke akhir status tujuan."}
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={() => setDragActive(true)}
        onDragCancel={() => setDragActive(false)}
        onDragEnd={(event) => { setDragActive(false); void handleDragEnd(event); }}>
        <div role="region" aria-label="Board task, dapat digeser horizontal" tabIndex={0} className="flex min-w-0 items-start gap-3 overflow-x-auto rounded-lg pb-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
          {visibleStatuses.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              baseQuery={baseQuery}
              permissions={permissions}
              refreshKey={refreshKey}
              canManage={canManage}
              onMove={moveTask}
            />
          ))}
        </div>
      </DndContext>
    </div>
  );
}

function useStableBoardQuery(
  filters: TaskToolbarFilters,
  search: string,
): TaskQuery {
  const clientId = filters.clientId;
  const projectId = filters.projectId;
  const assigneeId = filters.assigneeId;
  const priority = filters.priority;
  const unreadOnly = filters.unreadOnly;

  return useMemo<TaskQuery>(
    () => ({
      search: search || undefined,

      clientId: clientId || undefined,
      projectId: projectId || undefined,

      assigneeId: assigneeId || undefined,

      priority: priority === "ALL" ? undefined : priority,
      unreadOnly: unreadOnly ? "true" : undefined,
    }),
    [search, clientId, projectId, assigneeId, priority, unreadOnly],
  );
}
