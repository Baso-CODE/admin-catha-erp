import type { TaskPriority, TaskStatus } from "@/app/services/task.service";

import { cn } from "cn";

export const TASK_STATUS_META = {
  TODO: {
    label: "Todo",
    color: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
    dot: "bg-zinc-400",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  REVIEW: {
    label: "Review",
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  BLOCKED: {
    label: "Blocked",
    color: "bg-red-500/10 text-red-700 dark:text-red-400",
    dot: "bg-red-500",
  },
  COMPLETED: {
    label: "Completed",
    color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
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
    color: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300",
  },
  MEDIUM: {
    label: "Medium",
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  HIGH: {
    label: "High",
    color: "bg-red-500/10 text-red-700 dark:text-red-400",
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
