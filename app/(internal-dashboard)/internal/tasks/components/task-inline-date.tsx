"use client";

import { CalendarDays } from "lucide-react";
import { useState } from "react";

import type { TaskItem } from "@/app/services/task.service";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type DateProperty = "startDate" | "dueDate";

interface TaskInlineDateProps {
  task: TaskItem;
  property: DateProperty;
  canEdit: boolean;
  disabled: boolean;
  onSave: (value: string | null) => Promise<boolean>;
}

function toDateInput(value?: string | null): string {
  if (!value) return "";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "";
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Jakarta",
  }).formatToParts(date);

  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value;

  return [getPart("year"), getPart("month"), getPart("day")].join("-");
}

function formatDate(value?: string | null): string {
  if (!value) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export function TaskInlineDate({
  task,
  property,
  canEdit,
  disabled,
  onSave,
}: TaskInlineDateProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(toDateInput(task[property]));

  const label = property === "startDate" ? "Start Date" : "Due Date";

  const otherDate = toDateInput(
    property === "startDate" ? task.dueDate : task.startDate,
  );

  const invalid = Boolean(
    draft &&
    otherDate &&
    (property === "startDate" ? draft > otherDate : draft < otherDate),
  );

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();

    if (disabled || invalid) return;

    if (draft === toDateInput(task[property])) {
      setOpen(false);
      return;
    }

    const value = draft
      ? new Date(`${draft}T00:00:00.000Z`).toISOString()
      : null;

    const success = await onSave(value);

    if (success) {
      setOpen(false);
    }
  }

  if (!canEdit) {
    return (
      <span className="whitespace-nowrap text-xs text-muted-foreground">
        {formatDate(task[property])}
      </span>
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (disabled) return;

        if (nextOpen) {
          setDraft(toDateInput(task[property]));
        }

        setOpen(nextOpen);
      }}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled}
          aria-label={`${label} task ${task.title}`}
          className="h-8 w-full justify-start gap-2 px-2 text-xs font-normal">
          <CalendarDays
            className="size-3.5 text-muted-foreground"
            aria-hidden="true"
          />

          {formatDate(task[property])}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-72">
        <form onSubmit={handleSave} className="space-y-3">
          <p className="text-sm font-medium">{label}</p>

          <Input
            type="date"
            aria-label={label}
            aria-invalid={invalid}
            value={draft}
            disabled={disabled}
            min={property === "dueDate" ? otherDate || undefined : undefined}
            max={property === "startDate" ? otherDate || undefined : undefined}
            onChange={(event) => setDraft(event.target.value)}
          />

          {invalid && (
            <p role="alert" className="text-xs text-destructive">
              Due date tidak boleh sebelum start date.
            </p>
          )}

          <div className="flex justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => setDraft("")}>
              Clear
            </Button>

            <Button type="submit" size="sm" disabled={disabled || invalid}>
              {disabled ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
