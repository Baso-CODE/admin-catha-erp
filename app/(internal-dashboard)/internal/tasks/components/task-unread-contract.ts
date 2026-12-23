/** A missing or invalid count is unknown, not proof that the task has been read. */
export function taskUnreadCount(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;
}

/** A task may have zero unread notifications without ever having been opened. */
export function taskUnreadLabel(value: unknown): string | null {
  const count = taskUnreadCount(value);
  return count !== null && count > 0
    ? `${count} notifikasi task belum dibaca`
    : null;
}
