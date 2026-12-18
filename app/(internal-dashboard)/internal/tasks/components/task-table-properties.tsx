"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  LockKeyhole,
  SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  COLUMN_META,
  isColumnId,
  type TaskColumnId,
  type TaskTablePreferencesController,
} from "./task-table-preferences";

function PropertyRow({
  id,
  controller,
}: {
  id: TaskColumnId;
  controller: TaskTablePreferencesController;
}) {
  const { preferences, moveColumn, toggleColumn } = controller;
  const index = preferences.order.indexOf(id);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  const label = COLUMN_META[id].label;
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex min-w-0 items-center gap-1 rounded-md bg-popover py-1 ${isDragging ? "relative z-10 opacity-80 shadow-sm" : ""}`}>
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Seret kolom ${label}`}
        title={`Seret kolom ${label}`}
        className="touch-none rounded p-1 text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-1 text-sm">
        <span className="flex-1 truncate">{label}</span>
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-primary"
          checked={!preferences.hidden.includes(id)}
          onChange={() => toggleColumn(id)}
        />
      </label>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7"
        disabled={index <= 1}
        aria-label={`Pindahkan ${label} ke atas`}
        onClick={() => moveColumn(id, preferences.order[index - 1])}>
        <ChevronUp className="size-3.5" aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7"
        disabled={index >= preferences.order.length - 1}
        aria-label={`Pindahkan ${label} ke bawah`}
        onClick={() => moveColumn(id, preferences.order[index + 1])}>
        <ChevronDown className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}

export function TaskTableProperties({
  controller, actions,
}: {
  controller: TaskTablePreferencesController;
  actions?: ReactNode;
}) {
  const { preferences, ready, reset, moveColumn, storageUnavailable } =
    controller;
  const movable = preferences.order.filter((id) => id !== "title");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3">
      <div className="text-xs text-muted-foreground" role="status">
        {preferences.order.length - preferences.hidden.length} /{" "}
        {preferences.order.length} properties standar ditampilkan
        {storageUnavailable && (
          <span className="ml-2">
            Preferensi tidak dapat disimpan; perubahan hanya berlaku selama
            tabel terbuka.
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" disabled={!ready}>
            <SlidersHorizontal className="size-4" aria-hidden="true" />{" "}
            Properties
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-80 max-w-[calc(100vw-2rem)] max-h-[min(85dvh,640px)] overflow-y-auto gap-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Table Properties</h3>
            <Button type="button" size="sm" variant="ghost" onClick={reset}>
              Reset
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Centang untuk menampilkan kolom. Seret atau gunakan tombol panah
            untuk mengatur urutan.
          </p>
          <div className="flex items-center gap-2 rounded-md bg-muted/30 px-2 py-2 text-sm">
            <LockKeyhole
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="flex-1">Task Name</span>
            <span className="text-xs text-muted-foreground">Tetap tampil</span>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={({ active, over }) => {
              if (over && isColumnId(active.id) && isColumnId(over.id))
                moveColumn(active.id, over.id);
            }}>
            <SortableContext
              items={movable}
              strategy={verticalListSortingStrategy}>
              <div className="max-h-[min(50vh,420px)] overflow-y-auto">
                {movable.map((id) => (
                  <PropertyRow key={id} id={id} controller={controller} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <p className="border-t pt-2 text-xs text-muted-foreground">
            Preferensi disimpan di browser ini untuk akun Anda.
          </p>
        </PopoverContent>
      </Popover>
      {actions}
      </div>
    </div>
  );
}
