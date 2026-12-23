import type {
  TaskToolbarFilters,
  TaskViewMode,
} from "./components/task-toolbar";

export const DEFAULT_TASK_FILTERS: TaskToolbarFilters = {
  search: "",
  status: "ALL",
  priority: "ALL",
  projectId: "",
  clientId: "",
  assigneeId: "",
  sortBy: "createdAt",
  sortOrder: "desc",
};

const VIEWS = ["table", "board", "list", "calendar", "timeline"] as const;

const STATUSES = [
  "ALL",
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "BLOCKED",
  "COMPLETED",
] as const;

const PRIORITIES = ["ALL", "LOW", "MEDIUM", "HIGH"] as const;

const SORT_FIELDS = ["createdAt", "dueDate", "position"] as const;

const SORT_ORDERS = ["asc", "desc"] as const;

export interface TaskWorkspaceState {
  view: TaskViewMode;
  filters: TaskToolbarFilters;
  page: number;
}

function readOption<T extends string>(
  value: string | null,
  options: readonly T[],
  fallback: T,
): T {
  return options.find((option) => option === value) ?? fallback;
}

export function parseTaskWorkspaceUrl(
  params: URLSearchParams,
): TaskWorkspaceState {
  const requestedPage = Number(params.get("page") ?? "1");

  return {
    view: readOption(params.get("view"), VIEWS, "table"),

    filters: {
      search: params.get("q") ?? "",
      ...(params.get("unreadOnly") === "true" ? { unreadOnly: true } : {}),

      status: readOption(params.get("status"), STATUSES, "ALL"),

      priority: readOption(params.get("priority"), PRIORITIES, "ALL"),

      projectId: params.get("projectId") ?? "",
      clientId: params.get("clientId") ?? "",

      assigneeId: params.get("assigneeId") ?? "",

      sortBy: readOption(params.get("sortBy"), SORT_FIELDS, "createdAt"),

      sortOrder: readOption(params.get("sortOrder"), SORT_ORDERS, "desc"),
    },

    page:
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1,
  };
}

export function buildTaskWorkspaceUrl(
  state: TaskWorkspaceState,
  pathname = "/internal/tasks",
  existingParams = new URLSearchParams(),
) {
  const params = new URLSearchParams(existingParams);

  function setParam(key: string, value: string, defaultValue = "") {
    if (!value || value === defaultValue) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
  }

  setParam("view", state.view, "table");
  setParam("q", state.filters.search);
  setParam("unreadOnly", state.filters.unreadOnly ? "true" : "");
  setParam("status", state.filters.status, "ALL");
  setParam("priority", state.filters.priority, "ALL");
  setParam("projectId", state.filters.projectId);
  setParam("clientId", state.filters.clientId);
  setParam("assigneeId", state.filters.assigneeId);
  setParam("sortBy", state.filters.sortBy, "createdAt");
  setParam("sortOrder", state.filters.sortOrder, "desc");
  setParam("page", String(state.page), "1");

  const query = params.toString();

  return query ? `${pathname}?${query}` : pathname;
}

// Changing the client invalidates a previously selected project, not other filters.
export function withTaskClient(filters: TaskToolbarFilters, clientId: string): TaskToolbarFilters {
  return { ...filters, clientId, projectId: clientId === filters.clientId ? filters.projectId : "" };
}
export function taskClientHref(clientId: string, params: URLSearchParams) {
  const state = parseTaskWorkspaceUrl(params);
  return buildTaskWorkspaceUrl({ ...state, filters: withTaskClient(state.filters, clientId), page: 1 }, "/internal/tasks", params);
}
