import type { TaskToolbarFilters } from "./task-toolbar";

export type TaskFilterKey = "search" | "status" | "priority" | "clientId" | "projectId" | "assigneeId" | "unreadOnly";

type FilterOption = { value: string; label: string };
type FilterOptions = { clients: readonly FilterOption[]; projects: readonly FilterOption[]; assignees: readonly FilterOption[] };

export interface TaskFilterChip {
  key: TaskFilterKey;
  label: string;
}

const statusLabels = { TODO: "Todo", IN_PROGRESS: "In Progress", REVIEW: "Review", BLOCKED: "Blocked", COMPLETED: "Completed" };
const priorityLabels = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" };
function optionLabel(options: readonly FilterOption[], id: string) {
  return options.find(option => option.value === id)?.label || "Tidak tersedia";
}

export function taskFilterChips(filters: TaskToolbarFilters, options: FilterOptions): TaskFilterChip[] {
  const chips: TaskFilterChip[] = [];
  if (filters.unreadOnly) chips.push({ key: "unreadOnly", label: "Unread" });
  if (filters.search.trim()) chips.push({ key: "search", label: `Cari: ${filters.search.trim()}` });
  if (filters.clientId) chips.push({ key: "clientId", label: `Klien: ${optionLabel(options.clients, filters.clientId)}` });
  if (filters.projectId) chips.push({ key: "projectId", label: `Project: ${optionLabel(options.projects, filters.projectId)}` });
  if (filters.status !== "ALL") chips.push({ key: "status", label: `Status: ${statusLabels[filters.status]}` });
  if (filters.priority !== "ALL") chips.push({ key: "priority", label: `Priority: ${priorityLabels[filters.priority]}` });
  if (filters.assigneeId) chips.push({ key: "assigneeId", label: `Assignee: ${optionLabel(options.assignees, filters.assigneeId)}` });
  return chips;
}

// Client removal delegates to the existing dependent project reset contract.
export function clearTaskFilter(
  filters: TaskToolbarFilters, key: TaskFilterKey,
  changeClient: (filters: TaskToolbarFilters, clientId: string) => TaskToolbarFilters,
): TaskToolbarFilters {
  if (key === "clientId") return changeClient(filters, "");
  if (key === "unreadOnly") return { ...filters, unreadOnly: false };
  if (key === "status" || key === "priority") return { ...filters, [key]: "ALL" };
  return { ...filters, [key]: "" };
}
