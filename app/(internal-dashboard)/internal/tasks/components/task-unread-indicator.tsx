import { taskUnreadLabel } from "./task-unread-contract";

interface TaskUnreadIndicatorProps {
  count?: number;
}

/** Presentational only: no fetch, notification mutation, or local read state. */
export function TaskUnreadIndicator({ count }: TaskUnreadIndicatorProps) {
  const label = taskUnreadLabel(count);
  if (label === null) return null;

  return (
    <span
      data-task-unread-indicator=""
      title={label}
      className="mt-1 inline-flex shrink-0 self-start items-center">
      <span
        aria-hidden="true"
        className="size-2 rounded-full bg-blue-600 dark:bg-blue-400"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
