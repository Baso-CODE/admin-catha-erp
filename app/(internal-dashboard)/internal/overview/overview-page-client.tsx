"use client";

import {
  ArrowUpRight,
  CalendarDays,
  CircleAlert,
  ClipboardList,
  FolderKanban,
  RefreshCw,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { clientService } from "@/app/services/client.service";
import { revenueReportService } from "@/app/services/revenue-report.service";
import type { RevenueSummary } from "@/app/types/revenue-report.type";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  overviewService,
  ProjectOverview,
  TaskOverview,
} from "@/app/services/overview.service";
import { OverviewStatCard } from "./components/overview-stat-card";
import { OverviewTaskWorkspace } from "./components/overview-task-workspace";
import { ProjectHealth } from "./components/project-health";
import { RevenueTrendChart } from "./components/revenue-trend";
import {
  TASK_STATUS_CONFIG,
  TaskStatusOverview,
} from "./components/task-status-overview";

interface OverviewPageClientProps {
  user: {
    id: string;
    name: string;
    roles: string[];
    permissions: string[];
  };
}

interface DashboardData {
  activeClients: number | null;
  projectOverview: ProjectOverview | null;
  taskOverview: TaskOverview | null;
  revenue: RevenueSummary | null;
}

const EMPTY_DATA: DashboardData = {
  activeClients: null,
  projectOverview: null,
  taskOverview: null,
  revenue: null,
};

function formatMoney(value: string, currency: string) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return `${currency} ${value}`;
  }

  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${value}`;
  }
}

export function OverviewPageClient({ user }: OverviewPageClientProps) {
  const [data, setData] = useState<DashboardData>(EMPTY_DATA);

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const canReadClients = user.permissions.includes("client.read");

  const canReadProjects = user.permissions.includes("project.read");

  const canReadTasks = user.permissions.includes("task.read");

  const canReadRevenue =
    user.permissions.includes("invoice.read") &&
    user.permissions.includes("payment.read");

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      setLoading(true);

      const [clients, projects, tasks, revenue] = await Promise.allSettled([
        canReadClients
          ? clientService.getClients({
              status: "ACTIVE",
              page: 1,
              limit: 1,
            })
          : Promise.resolve(null),

        canReadProjects
          ? overviewService.getProjectOverview()
          : Promise.resolve(null),

        canReadTasks
          ? overviewService.getTaskOverview()
          : Promise.resolve(null),

        canReadRevenue
          ? revenueReportService.getSummary()
          : Promise.resolve(null),
      ] as const);

      if (cancelled) return;

      setData({
        activeClients:
          clients.status === "fulfilled"
            ? (clients.value?.meta.total ?? null)
            : null,

        projectOverview:
          projects.status === "fulfilled" ? projects.value : null,

        taskOverview: tasks.status === "fulfilled" ? tasks.value : null,

        revenue:
          revenue.status === "fulfilled" ? (revenue.value?.data ?? null) : null,
      });

      setLoading(false);
    }

    void loadOverview();

    return () => {
      cancelled = true;
    };
  }, [
    refreshKey,
    canReadClients,
    canReadProjects,
    canReadTasks,
    canReadRevenue,
  ]);

  const counts = data.taskOverview?.counts ?? null;

  const openTasks = data.taskOverview?.summary.openCount ?? null;

  const recentTasks = data.taskOverview?.recentTasks ?? null;

  const totalProjects = data.projectOverview?.summary.total ?? null;

  const shortcuts = [
    {
      title: "Task Management",
      description: "Kelola pekerjaan dan workflow",
      href: "/internal/tasks",
      available: canReadTasks,
    },
    {
      title: "Projects",
      description: "Monitoring project agensi",
      href: "/internal/projects",
      available: canReadProjects,
    },
    {
      title: "Clients & Contracts",
      description: "Kelola klien dan kontrak",
      href: "/internal/clients",
      available: canReadClients,
    },
    {
      title: "Reporting & Analytics",
      description: "Analisis performa bisnis",
      href: "/internal/reports",
      available:
        canReadClients || canReadProjects || canReadTasks || canReadRevenue,
    },
  ].filter((item) => item.available);

  return (
    <div className="mx-auto w-full max-w-[1800px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm text-muted-foreground">
            Agency Operations
          </p>

          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Selamat datang, {user.name}
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Ringkasan operasional dan performa agensi sesuai cakupan akses Anda.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={loading}
          onClick={() => setRefreshKey((key) => key + 1)}>
          <RefreshCw
            className={`size-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {(canReadClients || canReadProjects || canReadTasks) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {canReadClients && (
            <OverviewStatCard
              title="Active Clients"
              value={data.activeClients}
              description="Klien dengan status aktif"
              icon={<Users className="size-5" />}
              href="/internal/clients"
              loading={loading}
            />
          )}

          {canReadProjects && (
            <OverviewStatCard
              title="Total Projects"
              value={totalProjects}
              description="Seluruh project yang dapat diakses"
              icon={<FolderKanban className="size-5" />}
              href="/internal/projects"
              loading={loading}
            />
          )}

          {canReadTasks && (
            <>
              <OverviewStatCard
                title="Open Tasks"
                value={openTasks}
                description="Task yang belum diselesaikan"
                icon={<ClipboardList className="size-5" />}
                href="/internal/tasks"
                loading={loading}
              />

              <OverviewStatCard
                title="Blocked Tasks"
                value={counts?.BLOCKED ?? null}
                description="Task yang membutuhkan perhatian"
                icon={<CircleAlert className="size-5" />}
                href="/internal/tasks"
                loading={loading}
              />
            </>
          )}

          <OverviewStatCard
            title="Overdue Tasks"
            value={data.taskOverview?.summary.overdueCount ?? null}
            description="Task belum selesai yang melewati deadline"
            icon={<CalendarDays className="size-5" />}
            href="/internal/tasks"
            loading={loading}
          />
        </div>
      )}

      {canReadTasks && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <TaskStatusOverview counts={counts} loading={loading} />

          <Card className="min-w-0 shadow-none">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Recent Tasks</CardTitle>
                <CardDescription>
                  Lima task terbaru berdasarkan waktu dibuat.
                </CardDescription>
              </div>

              <Link
                href="/internal/tasks"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium hover:underline">
                Lihat semua
                <ArrowUpRight className="size-3.5" />
              </Link>
            </CardHeader>

            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <div
                      key={item}
                      className="h-12 animate-pulse rounded-md bg-muted"
                    />
                  ))}
                </div>
              ) : recentTasks === null ? (
                <p className="text-sm text-muted-foreground">
                  Gagal memuat task terbaru.
                </p>
              ) : recentTasks.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Belum ada task.
                </p>
              ) : (
                <div className="divide-y">
                  {recentTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {task.title}
                        </p>

                        <p className="truncate text-xs text-muted-foreground">
                          {task.taskCode} · {task.project.name}
                        </p>
                      </div>

                      <Badge variant="outline">
                        {
                          TASK_STATUS_CONFIG.find(
                            (item) => item.status === task.status,
                          )?.label
                        }
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {canReadTasks && (
        <OverviewTaskWorkspace
          data={data.taskOverview}
          loading={loading}
          permissions={user.permissions}
        />
      )}

      {canReadProjects && (
        <ProjectHealth data={data.projectOverview} loading={loading} />
      )}

      {canReadRevenue && (
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>Revenue Overview</CardTitle>
              <CardDescription>
                Ringkasan seluruh periode berdasarkan laporan revenue.
              </CardDescription>
            </div>

            <Link
              href="/internal/reports/revenue"
              className="inline-flex items-center gap-1 text-xs font-medium hover:underline">
              Lihat laporan
              <ArrowUpRight className="size-3.5" />
            </Link>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="h-24 animate-pulse rounded-lg bg-muted" />
            ) : !data.revenue ? (
              <p className="text-sm text-muted-foreground">
                Gagal memuat ringkasan revenue.
              </p>
            ) : data.revenue.summaryByCurrency.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada data revenue.
              </p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {data.revenue.summaryByCurrency.map((item) => (
                  <div
                    key={item.currency}
                    className="space-y-4 rounded-lg border p-4">
                    <Badge variant="outline">{item.currency}</Badge>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Net Revenue
                        </p>

                        <p className="mt-1 break-words text-xl font-semibold">
                          {formatMoney(item.netRevenue, item.currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">
                          Cash Collected
                        </p>

                        <p className="mt-1 break-words text-xl font-semibold">
                          {formatMoney(item.cashCollected, item.currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {canReadRevenue && <RevenueTrendChart refreshKey={refreshKey} />}

      {shortcuts.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Quick Access</h2>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {shortcuts.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start justify-between gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-muted/30">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{item.title}</p>

                  <p className="text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>

                <ArrowUpRight
                  className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <Card className="shadow-none">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Belum ada modul dashboard yang tersedia berdasarkan hak akses Anda.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
