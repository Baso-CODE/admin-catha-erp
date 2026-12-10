"use client";

import type { TaskPriority, TaskStatus } from "@/app/services/task.service";

import { useTaskClientOptions } from "@/components/task-client-options";
import { withTaskClient } from "../task-workspace-url";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { CalendarDays, LayoutGrid, List, RotateCcw, Search, Table2 } from "lucide-react";

export type TaskViewMode = "table" | "board" | "list" | "calendar" | "timeline";

export interface TaskToolbarFilters {
  search: string;
  status: TaskStatus | "ALL";
  priority: TaskPriority | "ALL";
  projectId: string;
  clientId: string;
  assigneeId: string;
  sortBy: "createdAt" | "dueDate" | "position";
  sortOrder: "asc" | "desc";
}

interface Option {
  value: string;
  label: string;
}

interface TaskToolbarProps {
  view: TaskViewMode;
  filters: TaskToolbarFilters;
  projects: Option[];
  assignees: Option[];
  onViewChange: (view: TaskViewMode) => void;
  onFiltersChange: (filters: TaskToolbarFilters) => void;
  onReset: () => void;
}

const VIEWS = [
  {
    value: "table",
    label: "Table",
    icon: Table2,
  },
  {
    value: "board",
    label: "Board",
    icon: LayoutGrid,
  },
  {
    value: "list",
    label: "List",
    icon: List,
  },
  { value: "calendar", label: "Calendar", icon: CalendarDays },
  { value: "timeline", label: "Timeline & Gantt", icon: CalendarDays },
] as const;

export function TaskToolbar({
  view,
  filters,
  projects,
  assignees,
  onViewChange,
  onFiltersChange,
  onReset,
}: TaskToolbarProps) {
  const { options: clients, enabled, loading, error, retry } = useTaskClientOptions();
  const updateFilter = <K extends keyof TaskToolbarFilters>(
    key: K,
    value: TaskToolbarFilters[K],
  ) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  return (
    <div className="min-w-0 space-y-3">
      <div className="border-b">
        <div
          role="group"
          aria-label="Task view"
          className="flex items-center gap-1 overflow-x-auto">
          {VIEWS.map((item) => {
            const Icon = item.icon;
            const isActive = view === item.value;

            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => onViewChange(item.value)}
                className={`relative flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? "border-foreground font-semibold text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}>
                <Icon className="size-4" aria-hidden="true" />

                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={filters.clientId || "ALL"} onValueChange={value => onFiltersChange(withTaskClient(filters, value === "ALL" ? "" : value))} disabled={!enabled || loading || !!error}>
          <SelectTrigger aria-label="Filter Brand / Klien" className="h-8 w-full min-w-0 sm:w-52">
            <SelectValue placeholder="Semua Brand / Klien" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Brand / Klien</SelectItem>
            {filters.clientId && !clients.some(client => client.id === filters.clientId) && <SelectItem value={filters.clientId} disabled>Klien tidak tersedia</SelectItem>}
            {clients.map(client => <SelectItem key={client.id} value={client.id}>{client.companyName}</SelectItem>)}
          </SelectContent>
        </Select>
        {loading && enabled && <span role="status" className="text-xs text-muted-foreground">Memuat klien...</span>}
        {error && enabled && <Button variant="outline" size="sm" type="button" onClick={retry}>Muat ulang klien</Button>}
        {!enabled && <span className="text-xs text-muted-foreground">Filter klien memerlukan akses client.read.</span>}

        <Select
          value={filters.status}
          onValueChange={(value) =>
            updateFilter("status", value as TaskStatus | "ALL")
          }>
          <SelectTrigger
            aria-label="Filter Status"
            className="h-8 w-full sm:w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">Semua Status</SelectItem>
            <SelectItem value="TODO">Todo</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="REVIEW">Review</SelectItem>
            <SelectItem value="BLOCKED">Blocked</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.priority}
          onValueChange={(value) =>
            updateFilter("priority", value as TaskPriority | "ALL")
          }>
          <SelectTrigger
            aria-label="Filter Priority"
            className="h-8 w-full sm:w-36">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">Semua Priority</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.projectId || "ALL"}
          onValueChange={(value) =>
            updateFilter("projectId", value === "ALL" ? "" : value)
          }>
          <SelectTrigger
            aria-label="Filter Project"
            className="h-8 w-full sm:w-44">
            <SelectValue placeholder="Project" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">Semua Project</SelectItem>

            {filters.projectId && !projects.some(project => project.value === filters.projectId) && <SelectItem value={filters.projectId} disabled>Project tidak tersedia</SelectItem>}
            {projects.map((project) => (
              <SelectItem key={project.value} value={project.value}>
                {project.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.assigneeId || "ALL"}
          onValueChange={(value) =>
            updateFilter("assigneeId", value === "ALL" ? "" : value)
          }>
          <SelectTrigger
            aria-label="Filter Assignee"
            className="h-8 w-full sm:w-44">
            <SelectValue placeholder="Assignee" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">Semua Assignee</SelectItem>

            {assignees.map((assignee) => (
              <SelectItem key={assignee.value} value={assignee.value}>
                {assignee.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {view !== "board" && view !== "timeline" && (
          <Select
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onValueChange={(value) => {
              const [sortBy, sortOrder] = value.split(":");

              onFiltersChange({
                ...filters,
                sortBy: sortBy as TaskToolbarFilters["sortBy"],
                sortOrder: sortOrder as TaskToolbarFilters["sortOrder"],
              });
            }}>
            <SelectTrigger
              aria-label="Urutkan Task"
              className="h-8 w-full sm:w-40">
              <SelectValue placeholder="Urutkan" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="createdAt:desc">Terbaru</SelectItem>

              <SelectItem value="createdAt:asc">Terlama</SelectItem>

              <SelectItem value="dueDate:asc">Deadline Terdekat</SelectItem>

              <SelectItem value="dueDate:desc">Deadline Terjauh</SelectItem>

              <SelectItem value="position:asc">Posisi Board</SelectItem>
            </SelectContent>
          </Select>
        )}

        <div className="relative min-w-36 flex-1">
          <Search
            className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />

          <Input
            aria-label="Cari task atau task code"
            value={filters.search}
            onChange={(event) => updateFilter("search", event.target.value)}
            placeholder="Cari task..."
            className="h-8 pl-8 text-sm"
          />
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onReset}
          title="Reset filter"
          aria-label="Reset filter">
          <RotateCcw className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
