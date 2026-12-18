import type { TaskPriority, TaskStatus } from "@/app/services/task.service";

import { cn } from "cn";

export const TASK_STATUS_META = {
  TODO: {
    label: "Todo",
    color: "bg-status-neutral text-status-neutral-foreground",
    dot: "bg-status-neutral-foreground",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "bg-status-info text-status-info-foreground",
    dot: "bg-status-info-foreground",
  },
  REVIEW: {
    label: "Review",
    color: "bg-status-warning text-status-warning-foreground",
    dot: "bg-status-warning-foreground",
  },
  BLOCKED: {
    label: "Blocked",
    color: "bg-status-danger text-status-danger-foreground",
    dot: "bg-status-danger-foreground",
  },
  COMPLETED: {
    label: "Completed",
    color: "bg-status-success text-status-success-foreground",
    dot: "bg-status-success-foreground",
  },
} satisfies Record<
  TaskStatus,
  {
    label: string;
    color: string;
    dot: string;
  }
>;

export const TASK_PRIORITY_META = {
  LOW: {
    label: "Low",
    color: "bg-status-neutral text-status-neutral-foreground",
  },
  MEDIUM: {
    label: "Medium",
    color: "bg-status-warning text-status-warning-foreground",
  },
  HIGH: {
    label: "High",
    color: "bg-status-danger text-status-danger-foreground",
  },
} satisfies Record<
  TaskPriority,
  {
    label: string;
    color: string;
  }
>;

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const item = TASK_STATUS_META[status];

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium",
        item.color,
      )}>
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", item.dot)}
      />

      {item.label}
    </span>
  );
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const item = TASK_PRIORITY_META[priority];

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium",
        item.color,
      )}>
      {item.label}
    </span>
  );
}
