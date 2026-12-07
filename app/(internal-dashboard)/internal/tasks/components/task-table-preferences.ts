"use client";

import { useEffect, useState } from "react";

export const TASK_COLUMNS = [
  { id: "title", label: "Task Name", width: 320, min: 240, visible: true },
  { id: "status", label: "Status", width: 180, min: 168, visible: true },
  { id: "priority", label: "Priority", width: 140, min: 120, visible: true },
  { id: "project", label: "Project", width: 220, min: 120, visible: true },
  { id: "assignee", label: "Assignee", width: 210, min: 168, visible: true },
  { id: "startDate", label: "Start Date", width: 170, min: 148, visible: true },
  { id: "dueDate", label: "Due Date", width: 170, min: 148, visible: true },
  {
    id: "createdAt",
    label: "Created At",
    width: 150,
    min: 120,
    visible: false,
  },
  {
    id: "updatedAt",
    label: "Updated At",
    width: 150,
    min: 120,
    visible: false,
  },
  { id: "subtasks", label: "Subtasks", width: 110, min: 96, visible: false },
  { id: "comments", label: "Comments", width: 110, min: 96, visible: false },
  {
    id: "attachments",
    label: "Attachments",
    width: 120,
    min: 104,
    visible: false,
  },
] as const;

export type TaskColumnId = (typeof TASK_COLUMNS)[number]["id"];
export const MAX_COLUMN_WIDTH = 800;
export const COLUMN_META = Object.fromEntries(
  TASK_COLUMNS.map((column) => [column.id, column]),
) as Record<TaskColumnId, (typeof TASK_COLUMNS)[number]>;

export interface TaskTablePreferences {
  order: TaskColumnId[];
  hidden: TaskColumnId[];
  widths: Record<TaskColumnId, number>;
}

export function defaultTablePreferences(): TaskTablePreferences {
  return {
    order: TASK_COLUMNS.map((column) => column.id),
    hidden: TASK_COLUMNS.filter((column) => !column.visible).map(
      (column) => column.id,
    ),
    widths: Object.fromEntries(
      TASK_COLUMNS.map((column) => [column.id, column.width]),
    ) as Record<TaskColumnId, number>,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isColumnId(value: unknown): value is TaskColumnId {
  return (
    typeof value === "string" &&
    TASK_COLUMNS.some((column) => column.id === value)
  );
}

export function clampColumnWidth(id: TaskColumnId, value: number) {
  if (!Number.isFinite(value)) return COLUMN_META[id].width;
  return Math.min(
    MAX_COLUMN_WIDTH,
    Math.max(COLUMN_META[id].min, Math.round(value)),
  );
}

export function normalizeTablePreferences(
  value: unknown,
): TaskTablePreferences {
  const defaults = defaultTablePreferences();
  if (!isRecord(value)) return defaults;

  const savedOrder = Array.isArray(value.order)
    ? value.order.filter(isColumnId)
    : [];
  const order = [
    ...new Set<TaskColumnId>(["title", ...savedOrder, ...defaults.order]),
  ];
  const savedHidden = Array.isArray(value.hidden)
    ? value.hidden.filter(isColumnId)
    : defaults.hidden;
  const hidden = [
    ...new Set([
      ...savedHidden,
      ...defaults.hidden.filter((id) => !savedOrder.includes(id)),
    ]),
  ].filter((id) => id !== "title");
  const rawWidths = isRecord(value.widths) ? value.widths : {};
  const widths = { ...defaults.widths };
  for (const id of order) {
    const raw = rawWidths[id];
    if (typeof raw === "number") widths[id] = clampColumnWidth(id, raw);
  }
  return { order, hidden, widths };
}

export function moveTableColumn(
  preferences: TaskTablePreferences,
  id: TaskColumnId,
  targetId: TaskColumnId,
): TaskTablePreferences {
  if (id === "title" || targetId === "title" || id === targetId)
    return preferences;
  const order = [...preferences.order];
  const from = order.indexOf(id);
  const to = order.indexOf(targetId);
  if (from < 1 || to < 1) return preferences;
  order.splice(from, 1);
  order.splice(to, 0, id);
  return { ...preferences, order };
}

export function useTaskTablePreferences(userId: string, controlled?: unknown, onChange?: (next:TaskTablePreferences)=>void) {
  const storageKey = `catha:task-table:v1:${userId}`;
  const [preferences, setPreferences] = useState(defaultTablePreferences);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

  useEffect(() => {
    let next = defaultTablePreferences();
    let unavailable = false;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        try {
          next = normalizeTablePreferences(JSON.parse(raw));
        } catch {
          // Invalid or outdated data falls back to defaults.
        }
      }
    } catch {
      unavailable = true;
    }
    setPreferences(next);
    setStorageUnavailable(unavailable);
    setLoadedKey(storageKey);
  }, [storageKey]);

  const ready = controlled !== undefined || loadedKey === storageKey;
  const current = controlled !== undefined ? normalizeTablePreferences(controlled) : ready ? preferences : defaultTablePreferences();

  function commit(next: TaskTablePreferences) {
    if (!ready) return;
    const normalized = normalizeTablePreferences(next);
    if (controlled !== undefined) { onChange?.(normalized); return; }
    setPreferences(normalized);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(normalized));
      setStorageUnavailable(false);
    } catch {
      setStorageUnavailable(true);
    }
  }

  return {
    preferences: current,
    ready,
    storageUnavailable: ready && storageUnavailable,
    toggleColumn: (id: TaskColumnId) => {
      if (id === "title") return;
      commit({
        ...current,
        hidden: current.hidden.includes(id)
          ? current.hidden.filter((item) => item !== id)
          : [...current.hidden, id],
      });
    },
    moveColumn: (id: TaskColumnId, targetId: TaskColumnId) => {
      commit(moveTableColumn(current, id, targetId));
    },
    resizeColumn: (id: TaskColumnId, width: number) => {
      commit({
        ...current,
        widths: { ...current.widths, [id]: clampColumnWidth(id, width) },
      });
    },
    reset: () => commit(defaultTablePreferences()),
  };
}

export type TaskTablePreferencesController = ReturnType<
  typeof useTaskTablePreferences
>;
