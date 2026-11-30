"use client";

import type { TaskItem } from "@/app/services/task.service";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface TaskAssigneeOption {
  value: string;
  label: string;
}

interface TaskInlineAssigneeProps {
  task: TaskItem;
  options: TaskAssigneeOption[];
  canEdit: boolean;
  disabled: boolean;
  onChange: (assigneeId: string | null) => void;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function AssigneeLabel({ name }: { name?: string | null }) {
  if (!name) {
    return <span className="text-xs text-muted-foreground">Unassigned</span>;
  }

  return (
    <span className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold">
        {getInitials(name)}
      </span>

      <span className="truncate text-xs">{name}</span>
    </span>
  );
}

export function TaskInlineAssignee({
  task,
  options,
  canEdit,
  disabled,
  onChange,
}: TaskInlineAssigneeProps) {
  const currentId = task.assigneeId ?? task.assignee?.id ?? null;

  const availableOptions = [...options];

  // Assignee existing tetap dapat ditampilkan
  // meskipun tidak terdapat pada halaman opsi saat ini.
  if (currentId && !availableOptions.some((item) => item.value === currentId)) {
    availableOptions.unshift({
      value: currentId,
      label: task.assignee?.name ?? "Current assignee",
    });
  }

  if (!canEdit) {
    return <AssigneeLabel name={task.assignee?.name} />;
  }

  return (
    <Select
      value={currentId ?? "__unassigned"}
      disabled={disabled}
      onValueChange={(value) => {
        const next = value === "__unassigned" ? null : value;

        if (next !== currentId) {
          onChange(next);
        }
      }}>
      <SelectTrigger
        aria-label={`Assignee task ${task.title}`}
        className="h-auto min-h-8 w-full min-w-36 max-w-56 border-0 bg-transparent px-1 shadow-none hover:bg-muted/50">
        <SelectValue>
          <AssigneeLabel name={task.assignee?.name} />
        </SelectValue>
      </SelectTrigger>

      <SelectContent>
        <SelectItem value="__unassigned">Unassigned</SelectItem>

        {availableOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <AssigneeLabel name={option.label} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
