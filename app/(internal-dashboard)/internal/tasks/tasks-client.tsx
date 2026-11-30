"use client";

import { projectService } from "@/app/services/project.service";

import {
  taskService,
  type TaskItem,
  type TaskListResponse,
  type TaskQuery,
} from "@/app/services/task.service";

import { userService } from "@/app/services/userManagement.service";

import { PermissionGuard } from "@/components/shared/permission-guard";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/useDebounce";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

import { useEffect, useMemo, useState } from "react";

import { usePathname, useSearchParams } from "next/navigation";

import { CreateTaskModal } from "./components/create-task-modal";
import { TaskBoardWorkspace } from "./components/task-board-workspace";
import { TaskList } from "./components/task-list";
import { TASK_PERMISSIONS } from "./components/task-permissions";
import { TaskTable } from "./components/task-table";

import {
  TaskToolbar,
  type TaskToolbarFilters,
  type TaskViewMode,
} from "./components/task-toolbar";

import { TaskQuickCreate } from "./components/task-quick-create";
import { useTaskInlineUpdate } from "./components/use-task-inline-update";
import {
  DEFAULT_TASK_FILTERS,
  buildTaskWorkspaceUrl,
  parseTaskWorkspaceUrl,
  type TaskWorkspaceState,
} from "./task-workspace-url";

const PAGE_SIZE = 20;

interface SelectOption {
  value: string;
  label: string;
}

interface TasksClientProps {
  permissions: string[];
}

interface TaskRequestState {
  key: string;
  revision: number;
  data: TaskListResponse | null;
  error: string | null;
}

export function TasksClient({ permissions }: TasksClientProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.toString();

  const workspace = useMemo(
    () => parseTaskWorkspaceUrl(new URLSearchParams(urlQuery)),
    [urlQuery],
  );

  const { view, filters, page } = workspace;

  const debouncedSearch = useDebounce(filters.search.trim(), 400);

  const searchPending = debouncedSearch !== filters.search.trim();

  const [refreshKey, setRefreshKey] = useState(0);

  const [result, setResult] = useState<TaskRequestState | null>(null);

  const [projects, setProjects] = useState<SelectOption[]>([]);

  const [assignees, setAssignees] = useState<SelectOption[]>([]);

  const [isFilterLoading, setIsFilterLoading] = useState(true);

  const [filterError, setFilterError] = useState(false);

  const canReadProjects = permissions.includes("project.read");

  const query = useMemo<TaskQuery>(
    () => ({
      search: debouncedSearch || undefined,

      status: filters.status === "ALL" ? undefined : filters.status,

      priority: filters.priority === "ALL" ? undefined : filters.priority,

      projectId: filters.projectId || undefined,

      assigneeId: filters.assigneeId || undefined,

      sortBy: view === "board" ? "position" : filters.sortBy,

      sortOrder: view === "board" ? "asc" : filters.sortOrder,

      page,
      limit: PAGE_SIZE,
    }),
    [
      debouncedSearch,
      filters.status,
      filters.priority,
      filters.projectId,
      filters.assigneeId,
      filters.sortBy,
      filters.sortOrder,
      view,
      page,
    ],
  );

  const requestKey = JSON.stringify(query);

  const isBoard = view === "board";

  const loading =
    !isBoard &&
    (searchPending ||
      result?.key !== requestKey ||
      (result?.data === null && result?.revision !== refreshKey));

  const refreshing = !isBoard && !loading && result?.revision !== refreshKey;

  const currentResult = isBoard || loading ? null : result;

  const tasks = currentResult?.data?.data ?? [];

  const total = currentResult?.data?.meta.total ?? 0;

  const totalPages = Math.max(currentResult?.data?.meta.totalPages ?? 1, 1);

  const error = currentResult?.error ?? null;

  const refreshTasks = () => {
    setRefreshKey((current) => current + 1);
  };

  const mutation = useTaskInlineUpdate({
    canUpdate: permissions.includes(TASK_PERMISSIONS.UPDATE),

    canAssign: permissions.includes(TASK_PERMISSIONS.ASSIGN),

    onRefresh: refreshTasks,

    onCommitted: (updatedTask: TaskItem) => {
      setResult((current) => {
        if (!current?.data) {
          return current;
        }

        return {
          ...current,
          data: {
            ...current.data,

            data: current.data.data.flatMap((task) => {
              if (task.id !== updatedTask.id) {
                return [task];
              }

              // Reassignment dapat mengubah access scope.
              // Tunggu GET berikutnya menentukan apakah
              // task masih boleh muncul dalam workspace.
              if (
                (task.assigneeId ?? null) !== (updatedTask.assigneeId ?? null)
              ) {
                return [];
              }

              return [updatedTask];
            }),
          },
        };
      });
    },
  });

  const navigateWorkspace = (next: TaskWorkspaceState, replace = false) => {
    const nextUrl = buildTaskWorkspaceUrl(
      next,
      pathname,
      new URLSearchParams(window.location.search),
    );

    if (replace) {
      window.history.replaceState(null, "", nextUrl);
    } else {
      window.history.pushState(null, "", nextUrl);
    }
  };

  useEffect(() => {
    let active = true;

    async function fetchFilterOptions() {
      setIsFilterLoading(true);
      setFilterError(false);

      const [projectResult, assigneeResult] = await Promise.allSettled([
        canReadProjects
          ? projectService.getAll({
              page: 1,
              limit: 100,
            })
          : Promise.resolve(null),

        userService.getUserOptions({
          permissions: ["task.read", "task.update"],
          limit: 100,
        }),
      ] as const);

      if (!active) return;

      setProjects(
        projectResult.status === "fulfilled"
          ? (projectResult.value?.data.map((project) => ({
              value: project.id,
              label: project.name,
            })) ?? [])
          : [],
      );

      setAssignees(
        assigneeResult.status === "fulfilled"
          ? assigneeResult.value.data.map((user) => ({
              value: user.id,
              label: user.name || user.email,
            }))
          : [],
      );

      setFilterError(
        projectResult.status === "rejected" ||
          assigneeResult.status === "rejected",
      );

      setIsFilterLoading(false);
    }

    void fetchFilterOptions();

    return () => {
      active = false;
    };
  }, [canReadProjects]);

  useEffect(() => {
    if (isBoard || searchPending) return;

    let active = true;

    taskService
      .getTasks(query)
      .then((response) => {
        if (!active) return;

        setResult({
          key: requestKey,
          revision: refreshKey,
          data: response,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;

        setResult({
          key: requestKey,
          revision: refreshKey,
          data: null,
          error: error instanceof Error ? error.message : "Gagal memuat task.",
        });
      });

    return () => {
      active = false;
    };
  }, [query, requestKey, refreshKey, searchPending, isBoard]);

  const handleFiltersChange = (nextFilters: TaskToolbarFilters) => {
    navigateWorkspace(
      {
        ...workspace,
        filters: nextFilters,
        page: 1,
      },
      true,
    );
  };

  const handleResetFilters = () => {
    navigateWorkspace(
      {
        ...workspace,
        filters: DEFAULT_TASK_FILTERS,
        page: 1,
      },
      true,
    );
  };

  const handleViewChange = (nextView: TaskViewMode) => {
    if (nextView === view) return;

    navigateWorkspace({
      ...workspace,
      view: nextView,
      page: 1,
    });
  };

  const changePage = (nextPage: number) => {
    navigateWorkspace({
      ...workspace,
      page: Math.max(1, Math.min(totalPages, nextPage)),
    });
  };

  const rangeLabel =
    tasks.length === 0
      ? "0 task pada halaman ini"
      : `${(page - 1) * PAGE_SIZE + 1}-${Math.min(
          page * PAGE_SIZE,
          total,
        )} dari ${total} task`;

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Agency Workspace
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Task Management
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Kelola pekerjaan, deadline, dan workflow tim.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={loading || refreshing || mutation.hasPending}
            onClick={refreshTasks}
            aria-label="Refresh task"
            title="Refresh task">
            <RefreshCw
              className={`size-4 ${loading || refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </Button>

          <PermissionGuard
            permissions={permissions}
            required={TASK_PERMISSIONS.CREATE}>
            <CreateTaskModal onSuccess={refreshTasks} />
          </PermissionGuard>
        </div>
      </div>

      <TaskToolbar
        view={view}
        filters={filters}
        projects={projects}
        assignees={assignees}
        onViewChange={handleViewChange}
        onFiltersChange={handleFiltersChange}
        onReset={handleResetFilters}
      />

      {refreshing && (
        <p role="status" className="text-xs text-muted-foreground">
          Menyinkronkan perubahan...
        </p>
      )}

      {isFilterLoading && (
        <p className="text-xs text-muted-foreground">
          Memuat pilihan filter...
        </p>
      )}

      {!isFilterLoading && filterError && (
        <p role="status" className="text-xs text-destructive">
          Sebagian pilihan filter gagal dimuat.
        </p>
      )}

      {!isBoard && !loading && !error && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {total} task ditemukan
          </p>

          <p className="text-xs text-muted-foreground">
            {view === "list" ? "List View" : "Table View"}
          </p>
        </div>
      )}

      {isBoard ? (
        searchPending ? (
          <div role="status" className="flex gap-4 overflow-hidden">
            <span className="sr-only">Memuat Board</span>
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="h-96 w-72 shrink-0 animate-pulse rounded-xl bg-muted"
              />
            ))}
          </div>
        ) : (
          <TaskBoardWorkspace
            key={JSON.stringify([
              debouncedSearch,
              filters.status,
              filters.priority,
              filters.projectId,
              filters.assigneeId,
            ])}
            filters={filters}
            search={debouncedSearch}
            permissions={permissions}
            refreshKey={refreshKey}
            disabled={mutation.hasPending}
            onRefresh={refreshTasks}
          />
        )
      ) : loading ? (
        <div role="status" className="space-y-2 rounded-lg border p-4">
          <span className="sr-only">Memuat task</span>

          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-10 animate-pulse rounded-md bg-muted"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="space-y-3 rounded-lg border p-10 text-center">
          <h3 className="font-medium">Gagal memuat task</h3>

          <p className="text-sm text-muted-foreground">{error}</p>

          <Button variant="outline" size="sm" onClick={refreshTasks}>
            Coba lagi
          </Button>
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <h3 className="font-medium">Task tidak ditemukan</h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Coba ubah pencarian atau filter yang digunakan.
          </p>

          {page > 1 && (
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => changePage(1)}>
              Kembali ke halaman pertama
            </Button>
          )}
        </div>
      ) : view === "table" ? (
        <TaskTable
          tasks={tasks}
          permissions={permissions}
          assignees={assignees}
          mutation={mutation}
          onRefresh={refreshTasks}
        />
      ) : (
        <TaskList
          tasks={tasks}
          permissions={permissions}
          assignees={assignees}
          mutation={mutation}
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            {permissions.includes(TASK_PERMISSIONS.MANAGE)
              ? Boolean(filters.projectId) &&
                filters.status === "ALL" &&
                filters.priority === "ALL" &&
                !filters.assigneeId &&
                !filters.search.trim() &&
                totalPages === 1
                ? "Drag & drop tersedia. Geser task untuk mengubah status atau posisi."
                : "Drag & drop tersedia ketika satu project dipilih, tanpa filter tambahan, dan seluruh task project yang dapat diakses berada pada satu halaman."
              : "Anda tidak memiliki izin untuk memindahkan task."}
          </p>

          <TaskBoard
            tasks={tasks}
            permissions={permissions}
            onRefresh={refreshTasks}
            allowReorder={
              Boolean(filters.projectId) &&
              filters.status === "ALL" &&
              filters.priority === "ALL" &&
              !filters.assigneeId &&
              !filters.search.trim() &&
              totalPages === 1
            }
          />
        </div>
      )}

      {view === "table" &&
        !loading &&
        !error &&
        permissions.includes(TASK_PERMISSIONS.CREATE) &&
        !filters.search.trim() &&
        !filters.assigneeId && (
          <TaskQuickCreate
            key={filters.projectId}
            projectId={filters.projectId}
            projectName={
              projects.find((project) => project.value === filters.projectId)
                ?.label ?? "Project terpilih"
            }
            status={filters.status === "ALL" ? "TODO" : filters.status}
            priority={filters.priority === "ALL" ? "MEDIUM" : filters.priority}
            disabled={mutation.hasPending || refreshing}
            onSuccess={refreshTasks}
          />
        )}

      {!isBoard && !loading && !error && total > 0 && (
        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{rangeLabel}</p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => changePage(page - 1)}
              aria-label="Halaman sebelumnya">
              <ChevronLeft className="size-4" aria-hidden="true" />
              Previous
            </Button>

            <span className="min-w-24 text-center text-xs text-muted-foreground">
              Page {page} / {totalPages}
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => changePage(page + 1)}
              aria-label="Halaman berikutnya">
              Next
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
