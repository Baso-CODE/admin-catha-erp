"use client";

import { ArrowUpRight, CalendarDays, CircleAlert, ClipboardList, FolderKanban, RefreshCw, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { clientService } from "@/app/services/client.service";
import { overviewService } from "@/app/services/overview.service";
import { projectReportService } from "@/app/services/project-report.service";
import { revenueReportService } from "@/app/services/revenue-report.service";
import { teamWorkloadReportService } from "@/app/services/team-workload-report.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RevenueEntitySelect } from "../reports/components/revenue-entity-select";
import { OverviewStatCard } from "./components/overview-stat-card";
import { OverviewTaskWorkspace } from "./components/overview-task-workspace";
import { ProjectHealth } from "./components/project-health";
import { TaskStatusOverview, TASK_STATUS_CONFIG } from "./components/task-status-overview";
import { RevenueTrendChart } from "./components/revenue-trend";
import { PerformanceAnalytics } from "./components/performance-analytics";
import { BusinessAnalytics } from "./components/business-analytics";
import { DashboardExport } from "./components/dashboard-export";
import { datesFor, dashboardParams, parseDashboardFilters, reportQueries, scopedFilters, validRange, type DashboardFilters, type Preset } from "./adr-filters";

interface OverviewPageClientProps { user: { id: string; name: string; roles: string[]; permissions: string[] } }
type Resource<T> = { key: string; data: T | null; error: boolean };
// A result belongs to one request key. Never display previous-filter or previous-user data.
function useResource<T, Q>(enabled: boolean, query: Q, identity: string, refresh: number, load: (q: Q) => Promise<T>) {
  const queryString = JSON.stringify(query);
  const key = JSON.stringify([identity, refresh, queryString]);
  const [state, setState] = useState<Resource<T> | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void Promise.resolve().then(() => load(JSON.parse(queryString) as Q)).then(data => {
      if (active) setState({ key, data, error: false });
    }).catch(() => {
      if (active) setState({ key, data: null, error: true });
    });
    return () => { active = false; };
  }, [enabled, key, queryString, load]);
  const current = enabled && state?.key === key ? state : null;
  return { data: current?.data ?? null, error: current?.error ?? false, loading: enabled && !current };
}
const loadClients = async (_: null) => (await clientService.getClients({ status: "ACTIVE", page: 1, limit: 1 })).meta.total;
const loadProjects = async (_: null) => overviewService.getProjectOverview();
const loadTasks = async (_: null) => overviewService.getTaskOverview();
const loadProjectReport = async (q: ReturnType<typeof reportQueries>["projects"]) => (await projectReportService.getOverview(q)).data;
const loadRevenue = async (q: ReturnType<typeof reportQueries>["revenue"]) => (await revenueReportService.getSummary(q)).data;
const loadWorkload = async (q: ReturnType<typeof reportQueries>["workload"]) => (await teamWorkloadReportService.getOverview(q)).data;
const presetLabels: Record<Preset, string> = { "this-month": "Bulan ini", "last-month": "Bulan lalu", "last-7": "7 hari terakhir", "last-30": "30 hari terakhir", custom: "Rentang khusus" };
function money(value: string, currency: string) {
  if (value.trim() === "" || !Number.isFinite(Number(value))) return "—";
  try { return new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value)); }
  catch { return `${currency} ${value}`; }
}
function Metric({ label, value }: { label: string; value: ReactNode }) {
  return <div className="min-w-0 rounded-lg border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-xl font-semibold tabular-nums">{value ?? "—"}</p></div>;
}
function ReportCard({ title, description, href, loading, error, children }: { title: string; description: string; href?: string; loading: boolean; error: boolean; children: ReactNode }) {
  return <Card className="min-w-0 shadow-none"><CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{title}</CardTitle>{href && <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium hover:underline">Lihat laporan <ArrowUpRight className="size-3.5" /></Link>}</div><CardDescription>{description}</CardDescription></CardHeader><CardContent aria-busy={loading}>{loading ? <div role="status" aria-label="Memuat laporan" className="h-24 animate-pulse rounded-lg bg-muted" /> : error ? <p role="alert" className="text-sm text-destructive">Laporan gagal dimuat. Gunakan Refresh untuk mencoba lagi.</p> : children}</CardContent></Card>;
}
function DateEditor({ filters, onApply }: { filters: DashboardFilters; onApply: (f: DashboardFilters) => void }) {
  const [from, setFrom] = useState(filters.dateFrom);
  const [to, setTo] = useState(filters.dateTo);
  const valid = validRange(from, to);
  return <div className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 space-y-1 text-xs"><span>Dari</span><input type="date" className="block h-9 w-full rounded-md border bg-background px-2 text-sm" value={from} onChange={e => setFrom(e.target.value)} /></label><label className="min-w-0 flex-1 space-y-1 text-xs"><span>Sampai</span><input type="date" className="block h-9 w-full rounded-md border bg-background px-2 text-sm" value={to} onChange={e => setTo(e.target.value)} /></label><Button size="sm" variant="outline" disabled={!valid} onClick={() => onApply({ ...filters, preset: "custom", dateFrom: from, dateTo: to })}>Terapkan</Button>{!valid && <p role="alert" className="w-full text-xs text-destructive">Rentang harus valid, urut dan maksimal 24 bulan kalender.</p>}</div>;
}
function ExecutiveOverview({ user }: OverviewPageClientProps) {
  const params = useSearchParams();
  const pathname = usePathname();
  const filters = scopedFilters(parseDashboardFilters(params), user.permissions);
  const queries = reportQueries(filters);
  const [refresh, setRefresh] = useState(0);
  const permission = (p: string) => user.permissions.includes(p);
  const canClient = permission("client.read"), canProject = permission("project.read"), canTask = permission("task.read");
  const canRevenue = permission("invoice.read") && permission("payment.read");
  const identity = JSON.stringify([user.id, [...user.permissions].sort()]);
  const clients = useResource(canClient, null, identity, refresh, loadClients);
  const projects = useResource(canProject, null, identity, refresh, loadProjects);
  const tasks = useResource(canTask, null, identity, refresh, loadTasks);
  const cohort = useResource(canProject && !filters.projectId, queries.projects, identity, refresh, loadProjectReport);
  const workload = useResource(canTask && (!filters.clientId || !!filters.projectId), queries.workload, identity, refresh, loadWorkload);
  const revenue = useResource(canRevenue, queries.revenue, identity, refresh, loadRevenue);
  const w = workload.data?.summary;
  const r = revenue.data;
  const setFilters = (next: DashboardFilters) => {
    const q = dashboardParams(next, params.toString());
    window.history.pushState(null, "", `${pathname}?${q.toString()}`);
  };
  const revenueHref = `/internal/reports/revenue?${new URLSearchParams(Object.entries(queries.revenue).filter((entry): entry is [string, string] => typeof entry[1] === "string")).toString()}`;
  const workloadHref = `/internal/reports/team-workload${filters.projectId ? `?projectId=${encodeURIComponent(filters.projectId)}` : ""}`;
  const projectHref = `/internal/reports/projects?${new URLSearchParams(Object.entries({ dateFrom: filters.dateFrom, dateTo: filters.dateTo, ...(filters.clientId ? { clientId: filters.clientId } : {}) })).toString()}`;
  return <div className="mx-auto w-full max-w-[1800px] space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-medium text-muted-foreground">Agency Operations / Executive Overview</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Selamat datang, {user.name}</h1><p className="mt-1 text-sm text-muted-foreground">Ringkasan bisnis dan operasional sesuai cakupan akses Anda.</p></div><Button variant="outline" onClick={() => setRefresh(k => k + 1)}><RefreshCw className="size-4" /> Refresh</Button></header>
    {(canRevenue || canProject || canTask) && <Card className="shadow-none"><CardHeader><CardTitle>Filter laporan</CardTitle><CardDescription>Preset tanggal mengikuti kalender Asia/Jakarta. Endpoint laporan existing menggunakan batas tanggal UTC. Snapshot operasional tidak mengikuti filter tanggal; cakupan setiap laporan dijelaskan di bawah.</CardDescription></CardHeader><CardContent className="space-y-3"><div className="flex flex-wrap gap-2">{Object.entries(presetLabels).filter(([p]) => p !== "custom").map(([p, label]) => <Button key={p} size="sm" variant={filters.preset === p ? "default" : "outline"} onClick={() => setFilters({ ...filters, preset: p as Exclude<Preset, "custom">, ...datesFor(p as Exclude<Preset, "custom">) })}>{label}</Button>)}<Button size="sm" variant="ghost" onClick={() => setFilters({ preset: "this-month", ...datesFor("this-month"), clientId: "", projectId: "" })}>Reset</Button></div><div className="grid gap-3 lg:grid-cols-2"><DateEditor key={`${filters.dateFrom}/${filters.dateTo}`} filters={filters} onApply={setFilters} /><div className="grid min-w-0 gap-2 sm:grid-cols-2">{canClient && <div className="space-y-1"><p className="text-xs">Client</p><RevenueEntitySelect type="client" value={filters.clientId} onChange={clientId => setFilters({ ...filters, clientId, projectId: "" })} /></div>}{canProject && <div className="space-y-1"><p className="text-xs">Project</p><RevenueEntitySelect key={filters.clientId} type="project" value={filters.projectId} clientId={filters.clientId} onChange={projectId => setFilters({ ...filters, projectId })} /></div>}</div></div><p className="text-xs text-muted-foreground">Periode: {filters.dateFrom} – {filters.dateTo}</p></CardContent></Card>}
    {(canClient || canProject || canTask) && <section className="space-y-3"><div><h2 className="text-lg font-semibold">Snapshot operasional</h2><p className="text-xs text-muted-foreground">Kondisi saat ini untuk seluruh data yang dapat diakses; tidak mengikuti filter laporan.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">{canClient && <OverviewStatCard title="Active Clients" value={clients.data} description="Klien aktif" icon={<Users className="size-5" />} href="/internal/clients" loading={clients.loading} />}{canProject && <OverviewStatCard title="Total Projects" value={projects.data?.summary.total ?? null} description="Project yang dapat diakses" icon={<FolderKanban className="size-5" />} href="/internal/projects" loading={projects.loading} />}{canTask && <><OverviewStatCard title="Open Tasks" value={tasks.data?.summary.openCount ?? null} description="Task belum selesai" icon={<ClipboardList className="size-5" />} href="/internal/tasks" loading={tasks.loading} /><OverviewStatCard title="Blocked Tasks" value={tasks.data?.summary.blockedCount ?? null} description="Task terhambat" icon={<CircleAlert className="size-5" />} href="/internal/tasks" loading={tasks.loading} /><OverviewStatCard title="Overdue Tasks" value={tasks.data?.summary.overdueCount ?? null} description="Task melewati deadline" icon={<CalendarDays className="size-5" />} href="/internal/tasks" loading={tasks.loading} /></>}</div>{(clients.error || projects.error || tasks.error) && <p role="alert" className="text-xs text-destructive">Sebagian snapshot gagal dimuat. Gunakan Refresh; data tidak tersedia bukan angka nol.</p>}</section>}
    {canRevenue && <section className="space-y-3"><h2 className="text-lg font-semibold">Financial performance</h2><ReportCard title="Revenue Overview" description="Net revenue berdasarkan kontrak finance existing, cash collected berdasarkan pembayaran; periode dan client/project terpilih. Mata uang tidak digabung." href={revenueHref} loading={revenue.loading} error={revenue.error}>{!r?.summaryByCurrency.length ? <p className="text-sm text-muted-foreground">Belum ada data revenue pada cakupan ini.</p> : <div className="grid gap-3 lg:grid-cols-2">{r.summaryByCurrency.map(item => <div key={item.currency} className="space-y-3 rounded-lg border p-3"><Badge variant="outline">{item.currency}</Badge><div className="grid grid-cols-2 gap-2"><Metric label="Net revenue" value={money(item.netRevenue, item.currency)} /><Metric label="Cash collected" value={money(item.cashCollected, item.currency)} /></div></div>)}</div>}</ReportCard><RevenueTrendChart key={`${identity}/${JSON.stringify(queries.revenue)}`} refreshKey={refresh} query={queries.revenue} /></section>}
    {(canProject || canTask) && <section className="space-y-3"><h2 className="text-lg font-semibold">Performance & attention</h2><div className="grid gap-4 xl:grid-cols-2">{canProject && <ReportCard title="Project Performance" description="Project dibuat pada periode terpilih; status saat ini, bukan jumlah project selesai selama periode. Mendukung client, tidak mendukung project individual." href={projectHref} loading={cohort.loading} error={cohort.error}>{filters.projectId ? <p className="text-sm text-muted-foreground">Ringkasan cohort tidak tersedia untuk filter satu project. Buka detail project atau kosongkan filter Project.</p> : cohort.data ? <div className="grid grid-cols-2 gap-2"><Metric label="Total project" value={cohort.data.summary.totalProjects} /><Metric label="In progress" value={cohort.data.summary.inProgressProjects} /><Metric label="Completed" value={cohort.data.summary.completedProjects} /><Metric label="Cancelled" value={cohort.data.summary.cancelledProjects} /></div> : <p className="text-sm text-muted-foreground">Data belum tersedia.</p>}</ReportCard>}{canTask && <ReportCard title="Team Workload" description="Snapshot berbasis jumlah task, bukan estimasi jam atau utilization. Mendukung project; tidak mendukung filter tanggal atau client tanpa project." href={workloadHref} loading={workload.loading} error={workload.error}>{filters.clientId && !filters.projectId ? <p className="text-sm text-muted-foreground">Pilih project untuk melihat workload dalam cakupan client ini.</p> : w ? <div className="grid grid-cols-2 gap-2"><Metric label="Active tasks" value={w.activeTasks} /><Metric label="Completed tasks" value={w.completedTasks} /><Metric label="Assignees" value={w.totalAssignees} /><Metric label="Completion (snapshot)" value={w.completionRate === null ? "—" : `${w.completionRate}%`} /></div> : <p className="text-sm text-muted-foreground">Data belum tersedia.</p>}</ReportCard>}</div>{canTask && <ReportCard title="Requires Attention" description="Snapshot masalah task pada cakupan workload. Kategori dapat tumpang tindih; tidak dijumlahkan." href={workloadHref} loading={workload.loading} error={workload.error}>{filters.clientId && !filters.projectId ? <p className="text-sm text-muted-foreground">Pilih project terlebih dahulu.</p> : w ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Metric label="Overdue" value={w.overdueTasks} /><Metric label="Blocked" value={w.blockedTasks} /><Metric label="Due soon" value={w.dueSoonTasks} /><Metric label="Unassigned" value={w.unassignedTasks} /></div> : <p className="text-sm text-muted-foreground">Data belum tersedia.</p>}</ReportCard>}</section>}
    <PerformanceAnalytics filters={filters} permissions={user.permissions} identity={identity} refresh={refresh} />
    <BusinessAnalytics filters={filters} permissions={user.permissions} identity={identity} refresh={refresh} currentRevenue={revenue.data} />
    <DashboardExport key={JSON.stringify([identity, filters, refresh])} filters={filters} permissions={user.permissions} />
    {canTask && <><div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"><TaskStatusOverview counts={tasks.data?.counts ?? null} loading={tasks.loading} /><ReportCard title="Recent Tasks" description="Lima task terbaru; snapshot tanpa filter laporan." href="/internal/tasks" loading={tasks.loading} error={tasks.error}>{!tasks.data?.recentTasks.length ? <p className="text-sm text-muted-foreground">Belum ada task.</p> : <div className="divide-y">{tasks.data.recentTasks.map(task => <div key={task.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{task.title}</p><p className="truncate text-xs text-muted-foreground">{task.taskCode} · {task.project.name}</p></div><Badge variant="outline">{TASK_STATUS_CONFIG.find(item => item.status === task.status)?.label ?? task.status}</Badge></div>)}</div>}</ReportCard></div><OverviewTaskWorkspace data={tasks.data} loading={tasks.loading} permissions={user.permissions} /></>}
    {canProject && <ProjectHealth data={projects.data} loading={projects.loading} />}
    {(canRevenue || canClient || canProject || canTask) ? <section className="space-y-3"><h2 className="text-lg font-semibold">Quick Access</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{ ok: canTask, href: "/internal/tasks", title: "Task Management" }, { ok: canProject, href: "/internal/projects", title: "Projects" }, { ok: canClient, href: "/internal/clients", title: "Clients & Contracts" }, { ok: canTask || canProject || canClient || canRevenue, href: "/internal/reports", title: "Reporting & Analytics" }].filter(x => x.ok).map(x => <Link key={x.href} href={x.href} className="flex justify-between rounded-xl border bg-card p-4 text-sm font-medium hover:border-primary/50">{x.title}<ArrowUpRight className="size-4" /></Link>)}</div></section> : <p className="text-sm text-muted-foreground">Belum ada modul dashboard yang tersedia berdasarkan hak akses Anda.</p>}
  </div>;
}
export function OverviewPageClient(props: OverviewPageClientProps) {
  return <Suspense fallback={<div role="status" className="p-6 text-sm text-muted-foreground">Memuat dashboard...</div>}><ExecutiveOverview {...props} /></Suspense>;
}
