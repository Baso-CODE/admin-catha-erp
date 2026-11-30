"use client";

import type {
  TaskItem,
  TaskPriority,
  TaskStatus,
} from "@/app/services/task.service";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  TaskPriorityBadge,
  TaskStatusBadge,
} from "./task-property-badge";

interface TaskInlinePropertyProps {
  task: TaskItem;
  property: "status" | "priority";
  canEdit: boolean;
  disabled?: boolean;
  onChange: (
    property: "status" | "priority",
    value: TaskStatus | TaskPriority,
  ) => void;
}

export function TaskInlineProperty({
  task,
  property,
  canEdit,
  disabled = false,
  onChange,
}: TaskInlinePropertyProps) {
  if (property === "status") {
    if (!canEdit) {
      return <TaskStatusBadge status={task.status} />;
    }

    return (
      <Select
        value={task.status}
        disabled={disabled}
        onValueChange={(value) => onChange("status", value as TaskStatus)}>
        <SelectTrigger
          aria-label={`Status task ${task.title}`}
          className="h-auto min-h-8 w-full min-w-36 border-0 bg-transparent px-1 shadow-none hover:bg-muted/50">
          <SelectValue>
            <TaskStatusBadge status={task.status} />
          </SelectValue>
        </SelectTrigger>

        <SelectContent>
          {(Object.keys(TASK_STATUS_META) as TaskStatus[]).map((status) => (
            <SelectItem key={status} value={status}>
              <TaskStatusBadge status={status} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (!canEdit) {
    return <TaskPriorityBadge priority={task.priority} />;
  }

  return (
    <Select
      value={task.priority}
      disabled={disabled}
      onValueChange={(value) => onChange("priority", value as TaskPriority)}>
      <SelectTrigger
        aria-label={`Priority task ${task.title}`}
        className="h-auto min-h-8 w-full min-w-24 border-0 bg-transparent px-1 shadow-none hover:bg-muted/50">
        <SelectValue>
          <TaskPriorityBadge priority={task.priority} />
        </SelectValue>
      </SelectTrigger>

      <SelectContent>
        {(Object.keys(TASK_PRIORITY_META) as TaskPriority[]).map((priority) => (
          <SelectItem key={priority} value={priority}>
            <TaskPriorityBadge priority={priority} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
