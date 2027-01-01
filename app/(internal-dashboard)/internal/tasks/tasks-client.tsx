"use client";
import {taskAssigneeIds,sameAssigneeIds} from "@/app/services/task-assignees";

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
import { DEPENDENCIES_CHANGED } from "@/app/services/task-dependencies.service";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

import {
  taskBulkService,
  type BulkTaskAction,
  type BulkTaskResult,
} from "@/app/services/task-bulk.service";
import { useEffect, useMemo, useRef, useState } from "react";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import type {
  ColumnSnapshot,
  SavedView,
  SavedViewConfig,
} from "@/app/services/task-saved-views.service";
import { CreateTaskModal } from "./components/create-task-modal";
import { TaskDetailModal } from "./components/task-detail-modal";
import { taskUnreadCount } from "./components/task-unread-contract";
import { unreadPageRecovery } from "@/lib/task-notification-read-contract";
import { isCurrentTaskReadEvent, TASK_READ_RECONCILE } from "@/lib/task-notification-read-events";
import { QUICK_CREATE_PARAM, TASK_DETAIL_PARAM, validRecordId, withoutCommandParam, workspaceQueryWithoutCommand } from "@/lib/global-command";
import { TaskBoardWorkspace } from "./components/task-board-workspace";
import {
  CUSTOM_CHANGED,
  CustomQueryControls,
  useCustomCatalog,
  type CustomQuery,
} from "./components/task-custom-table";
import { TaskList } from "./components/task-list";
import { TASK_PERMISSIONS } from "./components/task-permissions";
import {
  SAVED_VIEW_PARAM,
  applyViewUrl,
  captureViewParams,
  normalizeViewColumns,
  readBrowserColumns,
} from "./components/task-saved-view-state";
import {
  TaskSavedViewTabs,
  useSavedViews,
} from "./components/task-saved-view-tabs";
import { TaskTable } from "./components/task-table";
import { CalendarMonthControls, TaskCalendar } from "./components/task-calendar";
import { calendarMonthFromUrl } from "./components/calendar-contract";
import type { CalendarPresentation, CalendarWeekSelection } from "./components/calendar-presentation";
import { CalendarPlanningFilters, CalendarPlanningOverview } from "./components/calendar-planning";
import { validPlanningSummary } from "./components/calendar-planning-contract";
import { TaskTemplatesManager } from "./components/task-templates-manager";
import { TaskAutomationProjectSettings } from "./components/task-automation-project-settings";
import { TaskTimelineWorkspace } from "./components/task-timeline-workspace";
import { TaskWorkloadDialog } from "./components/task-workload-dialog";
import { MyTimesheetDialog } from "./components/task-time-entry-panel";
import { TeamTimesheetDialog } from "./components/task-team-timesheet";
import { TimesheetApprovalDialog } from "./components/task-timesheet-approval";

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
  clientId?: string;
}

interface TasksClientProps {
  permissions: string[];
  userId: string;
}

interface TaskRequestState {
  key: string;
  revision: number;
  data: TaskListResponse | null;
  error: string | null;
}

export function TasksClient({ permissions, userId }: TasksClientProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = workspaceQueryWithoutCommand(searchParams.toString());
  const requestedTask = searchParams.has(QUICK_CREATE_PARAM) ? null : searchParams.get(TASK_DETAIL_PARAM);
  const detailTaskId = permissions.includes(TASK_PERMISSIONS.READ) && validRecordId(requestedTask) ? requestedTask : null;
  const closeSearchDetail = (id: string) => {
    if (window.location.pathname !== pathname) return;
    const next = withoutCommandParam(pathname,window.location.search,TASK_DETAIL_PARAM,id);
    if (next !== null) window.history.replaceState(null,"",next+window.location.hash);
  };

  const workspace = useMemo(
    () => parseTaskWorkspaceUrl(new URLSearchParams(urlQuery)),
    [urlQuery],
  );

  const { view, filters, page } = workspace;
  const calendarMonth = calendarMonthFromUrl(searchParams.get("calendarMonth"));
  const pageSize = view === "calendar" ? 100 : PAGE_SIZE;
  const changeCalendarMonth = (month: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("calendarMonth", month);
    params.delete("page");
    window.history.pushState(null, "", pathname + (params.size ? "?" + params.toString() : ""));
  };

  const debouncedSearch = useDebounce(filters.search.trim(), 400);

  const searchPending = debouncedSearch !== filters.search.trim();

  const [refreshKey, setRefreshKey] = useState(0);
  const [taskReadKey, setTaskReadKey] = useState(0);
  const dataRefreshKey = refreshKey + taskReadKey;
  const [calendarPresentation,setCalendarPresentation] = useState<CalendarPresentation>("month");
  const [calendarWeekSelection,setCalendarWeekSelection] = useState<CalendarWeekSelection>(null);
  const { catalog: customCatalog, error: customCatalogError } =
    useCustomCatalog(refreshKey);
  const savedViews = useSavedViews(userId);
  const activeViewId =
    new URLSearchParams(urlQuery).get(SAVED_VIEW_PARAM) ?? "";
  const activeSavedView = savedViews.catalog?.views.find(
    (v) => v.id === activeViewId,
  );
  const [savedDraft, setSavedDraft] = useState<{
    id: string;
    version: string;
    userId: string;
    columns: SavedViewConfig["columns"];
  } | null>(null);
  const [viewEpoch, setViewEpoch] = useState(0);
  const draftMatches =
    savedDraft?.id === activeSavedView?.id && savedDraft?.userId === userId;
  const savedColumns = activeSavedView
    ? draftMatches && savedDraft
      ? savedDraft.columns
      : activeSavedView.config.columns
    : undefined;
  const savedViewStale =
    !!activeSavedView &&
    draftMatches &&
    savedDraft?.version !== activeSavedView.updatedAt;
  useEffect(() => {
    if (activeSavedView)
      setSavedDraft((old) =>
        old?.id === activeSavedView.id && old.userId === userId
          ? old
          : {
              id: activeSavedView.id,
              version: activeSavedView.updatedAt,
              userId,
              columns: activeSavedView.config.columns,
            },
      );
    else if (!activeViewId) setSavedDraft(null);
  }, [activeSavedView, activeViewId, userId]);
  const columnScope = JSON.stringify([userId, activeViewId, viewEpoch]);
  const columnSnapshot = useRef<{
    scope: string;
    columns: SavedViewConfig["columns"];
  } | null>(null);
  const activateSavedView = (selected: SavedView | null) => {
    setSavedDraft(
      selected
        ? {
            id: selected.id,
            version: selected.updatedAt,
            userId,
            columns: selected.config.columns,
          }
        : null,
    );
    setViewEpoch((n) => n + 1);
    window.history.pushState(
      null,
      "",
      applyViewUrl(pathname, window.location.search, selected),
    );
  };
  const updateSavedColumn = (
    kind: "builtin" | "custom",
    value: ColumnSnapshot,
  ) => {
    if (!activeSavedView) return;
    setSavedDraft((old) => {
      const current =
        old?.id === activeSavedView.id && old.userId === userId
          ? old
          : {
              id: activeSavedView.id,
              version: activeSavedView.updatedAt,
              userId,
              columns: activeSavedView.config.columns,
            };
      return { ...current, columns: { ...current.columns, [kind]: value } };
    });
  };
  const captureSavedView = (): SavedViewConfig => {
    if (!customCatalog) throw Error("Katalog custom field belum tersedia.");
    if (savedViewStale)
      throw Error(
        "View telah berubah. Klik ulang tab untuk memuat versi terbaru.",
      );
    if (activeViewId && !activeSavedView)
      throw Error("Saved view tidak tersedia. Pilih All Tasks dahulu.");
    const ids = customCatalog.fields
      .filter((f) => !f.archivedAt)
      .map((f) => f.id);
    const columns =
      savedColumns ??
      (columnSnapshot.current?.scope === columnScope
        ? columnSnapshot.current.columns
        : readBrowserColumns(userId, ids));
    return {
      params: captureViewParams(window.location.search),
      columns: normalizeViewColumns(columns, ids),
    };
  };
  const customQuery = useMemo<CustomQuery>(() => {
    const params = new URLSearchParams(urlQuery);
    const dir = params.get("customSortOrder");
    return {
      customFilters: params.get("customFilters") || undefined,
      customSortId: params.get("customSortId") || undefined,
      customSortOrder: dir === "asc" || dir === "desc" ? dir : undefined,
    };
  }, [urlQuery]);
  useEffect(() => {
    const changed = () => setRefreshKey((n) => n + 1);
    window.addEventListener(CUSTOM_CHANGED, changed);
    window.addEventListener(DEPENDENCIES_CHANGED, changed);
    const taskReadChanged = (event: Event) => { if (isCurrentTaskReadEvent(event)) setTaskReadKey(n => n + 1); };
    window.addEventListener(TASK_READ_RECONCILE, taskReadChanged);
    return () => {
      window.removeEventListener(CUSTOM_CHANGED, changed);
      window.removeEventListener(DEPENDENCIES_CHANGED, changed);
      window.removeEventListener(TASK_READ_RECONCILE, taskReadChanged);
    };
  }, []);
  const applyCustomQuery = (next: CustomQuery) => {
    const params = new URLSearchParams(window.location.search);
    for (const key of [
      "customFilters",
      "customSortId",
      "customSortOrder",
    ] as const) {
      const value = next[key];
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page");
    window.history.pushState(
      null,
      "",
      pathname + (params.size ? "?" + params.toString() : ""),
    );
  };
  const bulkLock = useRef(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkReport, setBulkReport] = useState<{
    result: BulkTaskResult;
    labels: Record<string, string>;
  } | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const [result, setResult] = useState<TaskRequestState | null>(null);

  const [projects, setProjects] = useState<SelectOption[]>([]);

  const [assignees, setAssignees] = useState<SelectOption[]>([]);

  const [isFilterLoading, setIsFilterLoading] = useState(true);

  const [filterError, setFilterError] = useState(false);

  const canReadProjects = permissions.includes("project.read");

  const visibleProjects = filters.clientId
    ? projects.filter((project) => project.clientId === filters.clientId)
    : projects;
  const quickProjectId =
    !filters.clientId ||
    visibleProjects.some((project) => project.value === filters.projectId)
      ? filters.projectId
      : "";

  const query = useMemo<TaskQuery>(
    () => ({
      search: debouncedSearch || undefined,
      unreadOnly: filters.unreadOnly ? "true" : undefined,
      ...(view === "table" || view === "calendar"
        ? { includeCustomFields: "true" as const, ...customQuery }
        : {}),
      ...(view === "calendar" ? { calendarMonth, calendarSummary:"true" as const } : {}),

      status: filters.status === "ALL" ? undefined : filters.status,

      priority: filters.priority === "ALL" ? undefined : filters.priority,

      clientId: filters.clientId || undefined,
      projectId: filters.projectId || undefined,

      assigneeId: filters.assigneeId || undefined,

      sortBy: view === "board" ? "position" : filters.sortBy,

      sortOrder: view === "board" ? "asc" : filters.sortOrder,

      page,
      limit: pageSize,
    }),
    [
      debouncedSearch,
      customQuery,
      filters.unreadOnly,
      filters.status,
      filters.priority,
      filters.clientId,
      filters.projectId,
      filters.assigneeId,
      filters.sortBy,
      filters.sortOrder,
      view,
      calendarMonth,
      pageSize,
      page,
    ],
  );

  const requestKey = JSON.stringify(query);

  const isBoard = view === "board";
  const isTimeline = view === "timeline";

  const loading =
    !isBoard && !isTimeline &&
    (searchPending ||
      result?.key !== requestKey ||
      (result?.data === null && result?.revision !== dataRefreshKey));

  const refreshing = !isBoard && !isTimeline && !loading && result?.revision !== dataRefreshKey;

  const currentResult = isBoard || isTimeline || loading ? null : result;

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
                !sameAssigneeIds(taskAssigneeIds(task),taskAssigneeIds(updatedTask))
              ) {
                return [];
              }

              return [
                {
                  ...updatedTask,
                  customFieldValues: task.customFieldValues,
                  // Mutation responses may omit the per-user count. Retain the
                  // existing snapshot until the authoritative list refresh.
                  unreadNotificationCount:
                    taskUnreadCount(updatedTask.unreadNotificationCount) ??
                    taskUnreadCount(task.unreadNotificationCount) ??
                    undefined,
                },
              ];
            }),
          },
        };
      });
    },
  });

  async function executeBulk(selected: TaskItem[], action: BulkTaskAction) {
    if (
      bulkLock.current ||
      mutation.hasPending ||
      refreshing ||
      loading ||
      error ||
      view !== "table" ||
      selected.length < 1 ||
      selected.length > PAGE_SIZE
    )
      return;
    const required =
      action.action === "delete"
        ? [TASK_PERMISSIONS.DELETE]
        : action.action === "assignee"
          ? [TASK_PERMISSIONS.UPDATE, TASK_PERMISSIONS.ASSIGN]
          : [TASK_PERMISSIONS.UPDATE];
    if (!required.every((permission) => permissions.includes(permission)))
      return;
    if (
      !selected.every((target) =>
        tasks.some(
          (task) =>
            task.id === target.id && task.updatedAt === target.updatedAt,
        ),
      )
    ) {
      setBulkError("Pilihan task telah berubah. Muat ulang dan pilih kembali.");
      return;
    }
    bulkLock.current = true;
    setBulkBusy(true);
    setBulkReport(null);
    setBulkError(null);
    const labels = Object.fromEntries(
      selected.map((task) => [
        task.id.toLowerCase(),
        `${task.taskCode} · ${task.title}`,
      ]),
    );
    try {
      const result = await taskBulkService.execute(
        selected.map(({ id, updatedAt }) => ({ id, updatedAt })),
        action,
      );
      setBulkReport({ result, labels });
    } catch {
      // A network error does not prove that the server rolled back the batch.
      setBulkError(
        "Hasil bulk belum dapat dipastikan. Data dimuat ulang; periksa hasil sebelum mengulangi aksi.",
      );
    } finally {
      // Discard stale rows, especially after reassignment or deletion.
      setResult(null);
      refreshTasks();
      bulkLock.current = false;
      setBulkBusy(false);
    }
  }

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
              clientId: filters.clientId || undefined,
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
              clientId: project.clientId,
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
  }, [canReadProjects, filters.clientId]);

  useEffect(() => {
    if (isBoard || isTimeline || searchPending) return;

    let active = true;

    taskService
      .getTasks(query)
      .then((response) => {
        if (!active) return;

        const recovery = unreadPageRecovery(query.unreadOnly === "true", query.page ?? 1, response.meta.totalPages);
        if (recovery !== null) {
          const params = new URLSearchParams(window.location.search);
          if (params.get("unreadOnly") === "true" && parseTaskWorkspaceUrl(params).page === query.page) {
            if (recovery === 1) params.delete("page");
            else params.set("page", String(recovery));
            window.history.replaceState(null, "", pathname + (params.size ? "?" + params.toString() : ""));
            return;
          }
        }

        setResult({
          key: requestKey,
          revision: dataRefreshKey,
          data: response,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;

        setResult({
          key: requestKey,
          revision: dataRefreshKey,
          data: null,
          error: error instanceof Error ? error.message : "Gagal memuat task.",
        });
      });

    return () => {
      active = false;
    };
  }, [query, requestKey, dataRefreshKey, searchPending, isBoard, isTimeline, pathname]);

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
      : `${(page - 1) * pageSize + 1}-${Math.min(
          page * pageSize,
          total,
        )} dari ${total} task`;

  return (
    <div className="w-full min-w-0 max-w-full space-y-5" aria-busy={bulkBusy}>
      {bulkBusy && (
        <p role="status" className="rounded-lg border bg-muted/30 p-3 text-sm">
          Memproses bulk action. Jangan tutup halaman.
        </p>
      )}
      {bulkError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-destructive/30 p-3 text-sm">
          <p>{bulkError}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setBulkError(null)}>
            Tutup
          </Button>
        </div>
      )}
      {bulkReport && (
        <section
          aria-label="Hasil bulk action"
          className="space-y-3 rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Hasil bulk action</h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setBulkReport(null)}>
              Tutup
            </Button>
          </div>
          <p role="status" className="text-sm">
            {bulkReport.result.succeeded} berhasil · {bulkReport.result.failed}{" "}
            gagal · {bulkReport.result.unknown} belum pasti ·{" "}
            {bulkReport.result.skipped} tidak diproses (dari{" "}
            {bulkReport.result.requested})
          </p>
          <details
            className="text-xs"
            open={
              bulkReport.result.failed +
                bulkReport.result.unknown +
                bulkReport.result.skipped >
              0
                ? true
                : undefined
            }>
            <summary className="cursor-pointer font-medium">
              Rincian setiap task
            </summary>
            <ul className="mt-2 max-h-52 space-y-2 overflow-y-auto text-muted-foreground">
              {bulkReport.result.results.map((item) => (
                <li key={item.id} className="break-words border-t pt-2">
                  <span className="font-medium text-foreground">
                    {bulkReport.labels[item.id] ?? item.id}
                  </span>
                  <p
                    className={
                      item.outcome === "failed" ? "text-destructive" : ""
                    }>
                    {
                      {
                        succeeded: "Berhasil",
                        failed: "Gagal",
                        unknown: "Belum pasti",
                        skipped: "Tidak diproses",
                      }[item.outcome]
                    }
                    {item.message ? ` — ${item.message}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
      <div className="min-w-0 space-y-5" inert={bulkBusy} data-catha-task-read-block={bulkBusy || mutation.hasPending ? "" : undefined}>
        <div className="min-w-0 space-y-4">
          <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                Task Management
              </h1>
              <p className="text-sm text-muted-foreground">
                Kelola pekerjaan, deadline, dan workflow tim.
              </p>
            </div>
            <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">
              {permissions.includes(TASK_PERMISSIONS.READ) && (
                <Button asChild variant="outline">
                  <Link href="/internal/user-guide/task-management" prefetch={false}>Lihat Panduan</Link>
                </Button>
              )}
              {permissions.includes(TASK_PERMISSIONS.READ) && (
                <Button asChild variant="outline">
                  <Link href="/internal/user-guide/task-management-advanced" prefetch={false}>Panduan Lanjutan</Link>
                </Button>
              )}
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
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <CreateTaskModal onSuccess={refreshTasks} />
              </div>
            </PermissionGuard>
            </div>
          </div>
          <div role="group" aria-label="Alat operasional task" className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border bg-card p-3 empty:hidden">
            {customCatalog?.canManage===true&&<TaskTemplatesManager disabled={bulkBusy||mutation.hasPending}/>}
            <TaskAutomationProjectSettings permissions={permissions} disabled={bulkBusy||mutation.hasPending}/>
            <TaskWorkloadDialog permissions={permissions} projects={projects} disabled={bulkBusy||mutation.hasPending}/>
            <MyTimesheetDialog permissions={permissions} disabled={bulkBusy||mutation.hasPending}/>
            <TeamTimesheetDialog permissions={permissions} disabled={bulkBusy||mutation.hasPending}/>
            <TimesheetApprovalDialog permissions={permissions} disabled={bulkBusy||mutation.hasPending}/>
            {customCatalog?.canManage===true&&permissions.includes("task.read")&&permissions.includes("task.manage")&&permissions.includes("task.create")&&<Button asChild variant="outline"><a href="/internal/tasks/recurring">Recurring Tasks</a></Button>}
          </div>
        </div>

        {detailTaskId && <TaskDetailModal key={detailTaskId} taskId={detailTaskId}
          permissions={permissions} initialOpen onClose={()=>closeSearchDetail(detailTaskId)}/>}
        <TaskSavedViewTabs
          store={savedViews}
          activeId={activeViewId}
          activate={activateSavedView}
          capture={captureSavedView}
          disabled={mutation.hasPending || bulkBusy}
          canCapture={
            !!customCatalog &&
            !loading &&
            !refreshing &&
            !searchPending &&
            !error &&
            !savedViewStale &&
            (!activeViewId || !!activeSavedView)
          }
        />
        {savedViewStale && (
          <p role="alert" className="text-sm text-destructive">
            View telah berubah. Klik ulang tab untuk memuat konfigurasi terbaru
            sebelum menyimpan.
          </p>
        )}
        <TaskToolbar
          view={view}
          filters={filters}
          projects={visibleProjects}
          assignees={assignees}
          onViewChange={handleViewChange}
          onFiltersChange={handleFiltersChange}
          onReset={handleResetFilters}
        />

        {(view === "table" || view === "calendar") && (
          <>
            {customCatalogError && (
              <p role="alert" className="text-xs text-destructive">
                Custom fields: {customCatalogError}
              </p>
            )}
            <CustomQueryControls
              key={JSON.stringify(customQuery)}
              fields={customCatalog?.fields.filter((f) => !f.archivedAt) ?? []}
              current={customQuery}
              onApply={applyCustomQuery}
              disabled={mutation.hasPending || bulkBusy}
            />
          </>
        )}
        {view !== "table" && view !== "calendar" &&
          (customQuery.customFilters || customQuery.customSortId) && (
            <p className="text-xs text-muted-foreground">
              Custom filter dan sort hanya diterapkan pada Table atau Calendar View.
            </p>
          )}
        {view === "calendar" && <>
          <CalendarMonthControls month={calendarMonth} onMonthChange={changeCalendarMonth} disabled={mutation.hasPending || bulkBusy}/>
          <CalendarPlanningFilters catalog={customCatalog} current={customQuery} onApply={applyCustomQuery} disabled={mutation.hasPending || bulkBusy || refreshing || loading}/>
          {!loading&&!error&&<CalendarPlanningOverview summary={currentResult?.data?.meta.calendarSummary} total={total} tasks={tasks} catalog={customCatalog} month={calendarMonth} disabled={refreshing}/>}
        </>}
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

        {!isBoard && !isTimeline && !loading && !error && (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-sm font-medium tabular-nums text-muted-foreground">
              {total} task ditemukan
            </p>

            <p className="text-xs text-muted-foreground">
              {view === "calendar" ? "Calendar View" : view === "list" ? "List View" : "Table View"}
            </p>
          </div>
        )}

        {isTimeline ? (
          <TaskTimelineWorkspace permissions={permissions} filters={filters} search={debouncedSearch} searchPending={searchPending} refreshKey={dataRefreshKey} urlQuery={urlQuery} pathname={pathname}/>
        ) : isBoard ? (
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
                filters.unreadOnly,
                filters.priority,
                filters.clientId,
                filters.projectId,
                filters.assigneeId,
              ])}
              filters={filters}
              search={debouncedSearch}
              permissions={permissions}
              refreshKey={dataRefreshKey}
              disabled={mutation.hasPending || bulkBusy}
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
            className="space-y-3 rounded-lg border bg-card p-5 text-center sm:p-10">
            <h3 className="font-medium">Gagal memuat task</h3>

            <p className="text-sm text-muted-foreground">{error}</p>

            <Button variant="outline" size="sm" onClick={refreshTasks}>
              Coba lagi
            </Button>
          </div>
        ) : view === "calendar" ? (
          <TaskCalendar month={calendarMonth} tasks={tasks} catalog={customCatalog} permissions={permissions} disabled={bulkBusy || refreshing || mutation.hasPending} total={total} page={page} totalPages={totalPages} planningReady={validPlanningSummary(currentResult?.data?.meta.calendarSummary,total)} planningProjects={visibleProjects} planningAssignees={assignees} planningProjectId={quickProjectId} planningUserId={userId} planningOptionsLoading={isFilterLoading} queueQuery={query} queueRevision={dataRefreshKey} onFirstPage={()=>changePage(1)} presentation={calendarPresentation} onPresentationChange={setCalendarPresentation} weekSelection={calendarWeekSelection} onWeekSelectionChange={setCalendarWeekSelection}/>
        ) : view === "table" ? (
          <TaskTable
            customCatalog={customCatalog}
            savedColumns={savedColumns}
            onSavedColumnChange={updateSavedColumn}
            onColumnSnapshot={(columns) => {
              columnSnapshot.current = { scope: columnScope, columns };
            }}
            key={columnScope}
            userId={userId}
            selectionKey={JSON.stringify([userId, urlQuery, dataRefreshKey])}
            bulkDisabled={bulkBusy || refreshing || mutation.hasPending}
            onBulk={executeBulk}
            onFirstPage={page > 1 ? () => changePage(1) : undefined}
            tasks={tasks}
            permissions={permissions}
            assignees={assignees}
            mutation={mutation}
            onRefresh={refreshTasks}
          />
        ) : tasks.length === 0 ? (
          <div className="rounded-lg border border-dashed p-5 text-center sm:p-12">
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
        ) : (
          <TaskList
            tasks={tasks}
            permissions={permissions}
            assignees={assignees}
            mutation={mutation}
          />
        )}

        {view === "table" &&
          !loading &&
          !error &&
          permissions.includes(TASK_PERMISSIONS.CREATE) &&
          !filters.search.trim() &&
          !filters.assigneeId &&
          !customQuery.customFilters && (
            <TaskQuickCreate
              key={`${filters.clientId}:${quickProjectId}`}
              projectId={quickProjectId}
              projectName={
                projects.find((project) => project.value === filters.projectId)
                  ?.label ?? "Project terpilih"
              }
              status={filters.status === "ALL" ? "TODO" : filters.status}
              priority={
                filters.priority === "ALL" ? "MEDIUM" : filters.priority
              }
              disabled={
                mutation.hasPending ||
                refreshing ||
                (Boolean(filters.clientId) && isFilterLoading)
              }
              onSuccess={refreshTasks}
            />
          )}

        {!isBoard && !isTimeline && !loading && !error && total > 0 && (
          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">{rangeLabel}</p>

            <div className="flex flex-wrap items-center gap-2">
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

              <span className="min-w-0 text-center text-xs tabular-nums text-muted-foreground">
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
    </div>
  );
}
