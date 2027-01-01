"use client";
import {taskAssigneeLabel} from "@/app/services/task-assignees";

import { ArrowUpRight, CalendarDays, ClipboardList } from "lucide-react";
import Link from "next/link";

import type {
  OverviewTask,
  TaskOverview,
} from "@/app/services/overview.service";

import { Badge } from "@/components/ui/badge";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { TaskDetailModal } from "../../tasks/components/task-detail-modal";
import { TaskUnreadIndicator } from "../../tasks/components/task-unread-indicator";
import { taskUnreadLabel } from "../../tasks/components/task-unread-contract";

interface OverviewTaskWorkspaceProps {
  data: TaskOverview | null;
  loading: boolean;
  permissions: string[];
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

interface TaskRowProps {
  task: OverviewTask;
  todayStart: string;
  permissions: string[];
}

function TaskRow({ task, todayStart, permissions }: TaskRowProps) {
  const unreadLabel = taskUnreadLabel(task.unreadNotificationCount);
  const isOverdue =
    task.dueDate !== null &&
    new Date(task.dueDate).getTime() < new Date(todayStart).getTime();

  return (
    <TaskDetailModal
      taskId={task.id}
      permissions={permissions}
      trigger={
        <button
          type="button"
          className="flex w-full min-w-0 flex-wrap items-start gap-2 rounded-md px-2 py-3 sm:flex-nowrap sm:gap-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Buka detail task ${task.title}${unreadLabel ? ` · ${unreadLabel}` : ""}`}>
          <div
            aria-hidden="true"
            className="mt-1 size-3.5 shrink-0 rounded-full border-2 border-muted-foreground/50"
          />

          <div className="min-w-0 flex-1 basis-48 space-y-1">
            <p className="flex min-w-0 items-start gap-1.5 text-sm font-medium"><TaskUnreadIndicator count={task.unreadNotificationCount}/><span className="min-w-0 break-words">{task.title}</span></p>

            <p className="truncate text-xs text-muted-foreground">
              {task.project.name}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">
                {taskAssigneeLabel(task)}
              </span>

              <Badge
                variant={task.priority === "HIGH" ? "status-danger" : task.priority === "MEDIUM" ? "status-warning" : "status-neutral"}>
                {task.priority}
              </Badge>
            </div>
          </div>

          <div className="w-full shrink-0 pl-6 text-left sm:w-auto sm:pl-0 sm:text-right">
            <p
              className={`text-xs ${
                isOverdue
                  ? "font-medium text-destructive"
                  : "text-muted-foreground"
              }`}>
              {task.dueDate ? formatDate(task.dueDate) : "Tanpa deadline"}
            </p>

            {isOverdue && (
              <p className="mt-1 text-[10px] font-medium text-destructive">
                Overdue
              </p>
            )}
          </div>
        </button>
      }
    />
  );
}

export function OverviewTaskWorkspace({
  data,
  loading,
  permissions,
}: OverviewTaskWorkspaceProps) {
  const sections = [
    {
      title: "My Tasks",
      description: data
        ? `${data.summary.myTasksCount} task belum selesai`
        : "Pekerjaan yang ditugaskan kepada Anda",
      icon: ClipboardList,
      tasks: data?.myTasks ?? [],
      emptyText: "Tidak ada task aktif untuk Anda.",
    },
    {
      title: "Upcoming Deadlines",
      description: data
        ? `${data.summary.upcomingCount} task jatuh tempo dalam 7 hari`
        : "Deadline hari ini hingga 6 hari berikutnya",
      icon: CalendarDays,
      tasks: data?.upcomingTasks ?? [],
      emptyText: "Tidak ada deadline dalam 7 hari.",
    },
  ];

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      {sections.map((section) => {
        const Icon = section.icon;

        return (
          <Card key={section.title} className="min-w-0 shadow-none">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2">
                  <Icon
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />

                  {section.title}
                </CardTitle>

                <Link
                  href="/internal/tasks"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium hover:underline">
                  Task Management
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <CardDescription>{section.description}</CardDescription>
            </CardHeader>

            <CardContent aria-busy={loading}>
              {loading ? (
                <div role="status" aria-label={`Memuat ${section.title}`} className="space-y-3">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-14 animate-pulse rounded-md bg-muted"
                    />
                  ))}
                </div>
              ) : !data ? (
                <p role="alert" className="py-6 text-center text-sm text-destructive">
                  Gagal memuat data task.
                </p>
              ) : section.tasks.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {section.emptyText}
                </p>
              ) : (
                <div className="divide-y">
                  {section.tasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      todayStart={data.period.todayStart}
                      permissions={permissions}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
