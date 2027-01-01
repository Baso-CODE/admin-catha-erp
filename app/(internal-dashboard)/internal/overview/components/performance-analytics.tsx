"use client";
import {taskAssigneeLabel} from "@/app/services/task-assignees";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { projectReportService } from "@/app/services/project-report.service";
import { teamWorkloadReportService } from "@/app/services/team-workload-report.service";
import { getTaskWorkload } from "@/app/services/task-workload.service";
import { taskTimerService } from "@/app/services/task-time-entry.service";
import type { DashboardFilters } from "../adr-filters";
import { performanceAvailability, resourceMetrics, ratio, formatDuration, sum } from "../adr-performance";

type Props = { filters: DashboardFilters; permissions: string[]; identity: string; refresh: number };
type Result<T> = { key: string; data: T | null; error: boolean };
function useReport<Q, T>(enabled: boolean, query: Q, identity: string, refresh: number, load: (q: Q) => Promise<T>) {
  const serialized = JSON.stringify(query);
  const key = JSON.stringify([identity, refresh, serialized]);
  const [result, setResult] = useState<Result<T> | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void Promise.resolve().then(() => load(JSON.parse(serialized) as Q)).then(data => {
      if (active) setResult({ key, data, error: false });
    }).catch(() => { if (active) setResult({ key, data: null, error: true }); });
    return () => { active = false; };
  }, [enabled, key, serialized, load]);
  const current = enabled && result?.key === key ? result : null;
  return { data: current?.data ?? null, loading: enabled && !current, error: current?.error ?? false };
}
const progress = async (q: Parameters<typeof projectReportService.getProgress>[0]) => (await projectReportService.getProgress(q)).data;
const timeline = async (q: Parameters<typeof projectReportService.getTimeline>[0]) => (await projectReportService.getTimeline(q)).data;
const assignees = async (q: Parameters<typeof teamWorkloadReportService.getAssignees>[0]) => (await teamWorkloadReportService.getAssignees(q)).data;
const issues = async (q: Parameters<typeof teamWorkloadReportService.getIssues>[0]) => (await teamWorkloadReportService.getIssues(q)).data;
const workload = (q: Parameters<typeof getTaskWorkload>[0]) => getTaskWorkload(q);
const actual = async (q: {from: string; to: string}) => (await taskTimerService.team(q.from, q.to)).data;
function pct(n: number | null | undefined) { return n == null || !Number.isFinite(n) ? "—" : `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`; }
function Metrics({ items }: { items: { name: string; value: ReactNode }[] }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{items.map(item => <div key={item.name} className="min-w-0 rounded-lg border p-3"><p className="text-xs text-muted-foreground">{item.name}</p><p className="mt-1 break-words text-lg font-semibold tabular-nums">{item.value ?? "—"}</p></div>)}</div>;
}
function ProgressBar({ label, completed, total }: { label: string; completed: number; total: number }) {
  const percent = ratio(completed, total);
  return <div className="space-y-1.5"><div className="flex flex-wrap justify-between gap-2 text-xs"><span>{label}</span><span className="tabular-nums">{completed}/{total} · {pct(percent)}</span></div><div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent === null ? undefined : Math.min(100, percent)} className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, percent ?? 0))}%` }} /></div></div>;
}
function Panel({ title, description, href, loading, error, children }: { title: string; description: string; href?: string; loading?: boolean; error?: boolean; children: ReactNode }) {
  return <Card className="min-w-0 shadow-none"><CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{title}</CardTitle>{href && <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium hover:underline">Detail <ArrowUpRight className="size-3.5" aria-hidden="true" /></Link>}</div><CardDescription>{description}</CardDescription></CardHeader><CardContent className="space-y-4" aria-busy={!!loading}>{loading ? <div role="status" aria-label={`Memuat ${title}`} className="h-32 animate-pulse rounded-lg bg-muted" /> : error ? <p role="alert" className="text-sm text-destructive">Data gagal dimuat atau akses tidak tersedia. Gunakan Refresh atau persempit filter.</p> : children}</CardContent></Card>;
}
const Empty = ({ text = "Belum ada data dalam cakupan ini." }: { text?: string }) => <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{text}</p>;
function queryLink(path: string, params: Record<string, string>) {
  const q = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  return q.size ? `${path}?${q}` : path;
}
function ProjectAnalytics({ filters, permissions, identity, refresh }: Props) {
  const available = performanceAvailability(filters, permissions).project;
  const q = { dateFrom: filters.dateFrom, dateTo: filters.dateTo, clientId: filters.clientId || undefined, page: 1, limit: 5 };
  const p = useReport(available, q, identity, refresh, progress);
  const t = useReport(available, q, identity, refresh, timeline);
  const href = queryLink("/internal/reports/projects", { dateFrom: filters.dateFrom, dateTo: filters.dateTo, clientId: filters.clientId });
  if (!permissions.includes("project.read")) return null;
  if (!available) return <Panel title="Project Performance Analytics" description="Endpoint cohort existing tidak menerima Project ID." href={`/internal/projects/${encodeURIComponent(filters.projectId)}`}><Empty text="Buka detail project terpilih, atau kosongkan filter Project untuk melihat cohort." /></Panel>;
  const ps = p.data?.summary, ts = t.data?.summary;
  return <section className="space-y-3"><div><h2 className="text-lg font-semibold">Project Performance Analytics</h2><p className="text-xs text-muted-foreground">Cohort project yang dibuat pada {filters.dateFrom} – {filters.dateTo} (batas UTC). Progres dan status adalah kondisi saat ini, bukan aktivitas yang terjadi hanya pada periode tersebut.</p></div><div className="grid gap-4 xl:grid-cols-2">
    <Panel title="Delivery Progress" description="Agregat seluruh cohort dari API; daftar maksimum 5 project terbaru. Service cancelled dikecualikan dari denominator." href={href} loading={p.loading} error={p.error}>
      {ps ? <><Metrics items={[{name:"Project dalam cohort",value:ps.totalProjects},{name:"Blocked tasks",value:ps.tasks.blocked},{name:"Cancelled services",value:ps.services.cancelled}]} /><ProgressBar label="Task completion" completed={ps.tasks.completed} total={ps.tasks.total} /><ProgressBar label="Service completion" completed={ps.services.completed} total={ps.services.eligible} />{p.data?.data.length ? <div className="divide-y">{p.data.data.map(item => <div key={item.id} className="space-y-2 py-3"><div className="flex flex-wrap justify-between gap-2"><Link href={`/internal/projects/${encodeURIComponent(item.id)}`} className="min-w-0 break-words text-sm font-medium hover:underline">{item.name}</Link><Badge variant="outline">{item.projectCode}</Badge></div><ProgressBar label="Task" completed={item.taskProgress.completed} total={item.taskProgress.total} /><ProgressBar label="Service" completed={item.serviceProgress.completed} total={item.serviceProgress.eligible} /></div>)}</div> : <Empty />}</> : <Empty text="Data progres tidak tersedia." />}
    </Panel>
    <Panel title="Deadline & On-time Delivery" description="Klasifikasi timeline berdasarkan tanggal target dan actual end date. Project selesai tanpa actual end date tidak masuk denominator on-time." href={href} loading={t.loading} error={t.error}>
      {ts ? <><Metrics items={[{name:"On time",value:pct(ts.onTimeCompletionRate)},{name:"Completed on time",value:ts.completedOnTime},{name:"Completed late",value:ts.completedLate},{name:"Overdue",value:ts.overdueProjects},{name:"Due soon",value:ts.dueSoonProjects},{name:"Actual date missing",value:ts.completedWithoutActualDate}]} /><p className="text-xs text-muted-foreground">Snapshot: {t.data?.asOfDate.slice(0,10)} · {t.data?.timezone}</p>{t.data?.data.length ? <div className="divide-y">{t.data.data.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div className="min-w-0"><Link href={`/internal/projects/${encodeURIComponent(item.id)}`} className="break-words text-sm font-medium hover:underline">{item.name}</Link><p className="text-xs text-muted-foreground">Target {item.targetEndDate.slice(0,10)}</p></div><Badge variant="outline">{item.timelineStatus.replaceAll("_", " ")}</Badge></div>)}</div> : <Empty />}</> : <Empty text="Data timeline tidak tersedia." />}
    </Panel>
  </div></section>;
}
function TeamAnalytics({ filters, permissions, identity, refresh }: Props) {
  const a = performanceAvailability(filters, permissions);
  const task = permissions.includes("task.read"), manage = permissions.includes("task.manage");
  const q = { projectId: filters.projectId || undefined, page: 1, limit: 5 };
  const members = useReport(a.assignees, q, identity, refresh, assignees);
  const problems = useReport(a.assignees, { ...q, issueType: "ALL" as const }, identity, refresh, issues);
  const range = { from: filters.dateFrom, to: filters.dateTo };
  const effort = useReport(a.workload, { ...range, projectId: filters.projectId }, identity, refresh, workload);
  const time = useReport(a.actual, range, identity, refresh, actual);
  if (!task) return null;
  const href = queryLink("/internal/reports/team-workload", {projectId: filters.projectId});
  const scopedReason = filters.clientId && !filters.projectId ? "Pilih project agar data sesuai client." : "";
  const effortReason = scopedReason || (!a.rangeOk ? "Pilih rentang maksimal 31 hari untuk estimasi dan kapasitas." : "");
  const resources = effort.data?.rows.map(row => ({ row, metrics: resourceMetrics(row, effort.data!.fullCapacity) })) ?? [];
  const validMetrics = resources.flatMap(r => r.metrics ? [r.metrics] : []);
  const totalsKnown = resources.length === 0 || validMetrics.length > 0;
  const timeReason = filters.clientId || filters.projectId ? "Team Timesheet tidak mendukung filter client/project. Kosongkan filter entitas untuk melihat actual time." : !a.rangeOk ? "Pilih rentang maksimal 31 hari untuk actual time." : "";
  const timeRows = new Map<string, { name: string; minutes: number }>();
  for (const entry of time.data?.rows ?? []) { if (entry.voidedAt !== null) continue; const row = timeRows.get(entry.userId); timeRows.set(entry.userId, { name: entry.user.name, minutes: (row?.minutes ?? 0) + entry.minutes }); }
  const sortedTime = [...timeRows.entries()].sort((x, y) => y[1].minutes - x[1].minutes || x[0].localeCompare(y[0]));
  return <section className="space-y-3"><div><h2 className="text-lg font-semibold">Team Productivity & Utilization</h2><p className="text-xs text-muted-foreground">Jumlah task, estimasi terjadwal, dan waktu tercatat adalah metrik berbeda; bukan penilaian kinerja individu.</p></div><div className="grid gap-4 xl:grid-cols-2">
    <Panel title="Task Load by Assignee" description="Snapshot task; lima assignee dengan task aktif terbanyak sesuai urutan API. Tidak mengikuti tanggal." href={href} loading={members.loading} error={members.error}>{scopedReason ? <Empty text={scopedReason} /> : members.data?.data.length ? <div className="divide-y">{members.data.data.map(item => <div key={item.assignee.id} className="space-y-2 py-3"><div className="flex flex-wrap items-center justify-between gap-2"><Link href={queryLink("/internal/reports/team-workload", { projectId: filters.projectId, assigneeId: item.assignee.id })} className="break-words text-sm font-medium hover:underline">{item.assignee.name}</Link><Badge variant="outline">{item.activeTasks} active</Badge></div><ProgressBar label="Completed (snapshot)" completed={item.completedTasks} total={item.totalTasks} /><p className="text-xs text-muted-foreground">{item.overdueTasks} overdue · {item.blockedTasks} blocked</p></div>)}</div> : <Empty />}</Panel>
    <Panel title="Task Issues" description="Lima item dari laporan issue existing; tags dapat tumpang tindih. Snapshot, bukan riwayat periode." href={href} loading={problems.loading} error={problems.error}>{scopedReason ? <Empty text={scopedReason} /> : problems.data?.data.length ? <div className="divide-y">{problems.data.data.map(item => <div key={item.id} className="space-y-1 py-3"><p className="break-words text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.taskCode} · {item.project.name} · {taskAssigneeLabel(item)}</p><div className="flex flex-wrap gap-1">{item.issueTags.map(tag => <Badge key={tag} variant="outline">{tag.replaceAll("_", " ")}</Badge>)}</div></div>)}</div> : <Empty />}</Panel>
  </div>
  <Panel title="Scheduled Effort & Capacity" description={`Estimasi task belum selesai untuk ${range.from} – ${range.to} (WIB). Kapasitas hanya tersedia pada scope penuh tanpa filter project; effort tidak terjadwal tidak masuk utilization.`} href="/internal/tasks" loading={effort.loading} error={effort.error}>
    {effortReason ? <Empty text={effortReason} /> : effort.data ? <><Metrics items={[{name:"Known scheduled effort",value:formatDuration(totalsKnown ? sum(validMetrics.map(m => m.knownMinutes)) : null)},{name:"Missing estimate (task-days)",value:totalsKnown ? sum(validMetrics.map(m => m.unknownTaskDays)) : null},{name:"Known unallocated effort",value:formatDuration(totalsKnown ? sum(validMetrics.map(m => m.unallocatedMinutes)) : null)}]} />{resources.some(r => !r.metrics) && <p role="alert" className="text-xs text-destructive">Sebagian data resource tidak valid; total hanya mencakup baris valid.</p>}{!effort.data.fullCapacity && <p className="text-xs text-muted-foreground">Kapasitas dan utilization tidak tersedia pada scope/filter saat ini.</p>}{resources.length ? <div className="overflow-x-auto"><table className="w-full min-w-[690px] text-left text-xs"><thead><tr className="border-b text-muted-foreground"><th className="p-2">Resource</th><th className="p-2 text-right">Scheduled*</th><th className="p-2 text-right">Missing estimate</th><th className="p-2 text-right">Capacity</th><th className="p-2 text-right">Utilization*</th><th className="p-2 text-right">Known over days</th></tr></thead><tbody>{resources.map(({row, metrics:m}) => <tr key={row.assigneeId ?? "unassigned"} className="border-b"><th scope="row" className="p-2 font-medium">{row.name}</th><td className="p-2 text-right tabular-nums">{formatDuration(m?.knownMinutes ?? null)}</td><td className="p-2 text-right tabular-nums">{m?.unknownTaskDays ?? "—"}</td><td className="p-2 text-right tabular-nums">{formatDuration(m?.capacityMinutes ?? null)}</td><td className={`p-2 text-right tabular-nums ${(m?.utilization ?? 0) > 100 ? "font-semibold text-destructive" : ""}`}>{pct(m?.utilization)}</td><td className="p-2 text-right tabular-nums">{m?.knownOverDays ?? "—"}</td></tr>)}</tbody></table></div> : <Empty />}<p className="text-xs text-muted-foreground">* Utilization = estimasi terjadwal ÷ kapasitas pada rentang ini. Ditampilkan hanya bila kapasitas lengkap, positif, dan seluruh estimate terjadwal diketahui. Known over days adalah batas bawah hari overload. Data tidak mencakup task selesai; daftar resource mengikuti akses dan cakupan API, bukan selalu seluruh tim.</p></> : <Empty text="Data estimasi tidak tersedia." />}
  </Panel>
  {manage && <Panel title="Actual Logged Time" description={`Waktu tercatat non-void dalam Team Timesheet ${range.from} – ${range.to} (WIB), terpisah dari estimasi. Tidak berarti seluruh entry sudah disetujui.`} href="/internal/tasks" loading={time.loading} error={time.error}>{timeReason ? <Empty text={timeReason} /> : time.data ? <><Metrics items={[{name:"Logged time",value:formatDuration(time.data.totalMinutes)},{name:"Contributors with entries",value:timeRows.size},{name:"Scope",value:time.data.scope === "ALL" ? "Full access" : "Scoped"}]} />{sortedTime.length ? <div className="divide-y">{sortedTime.map(([id,item]) => <div key={id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span>{item.name}</span><span className="font-medium tabular-nums">{formatDuration(item.minutes)}</span></div>)}</div> : <Empty />}<p className="text-xs text-muted-foreground">Hanya entry dalam scope dan rentang; tidak termasuk running timer. Tidak dibandingkan langsung dengan estimasi task lifetime.</p></> : <Empty text="Data timesheet tidak tersedia." />}</Panel>}
  </section>;
}
export function PerformanceAnalytics(props: Props) {
  return <><ProjectAnalytics {...props} /><TeamAnalytics {...props} /></>;
}
