"use client";

import { ArrowRight, CheckCircle2, FolderKanban, ReceiptText, RefreshCw, ShieldCheck, Ticket } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { type ClientDashboardResponse, clientPortalService } from "@/app/services/client-portal.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PortalState } from "./components/portal-state";
import { portalPriorityActions, portalStatusTone } from "./components/portal-presentation";

export function PortalDashboardClient() {
  const [data, setData] = useState<ClientDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const request = useRef(0);

  const loadDashboard = useCallback(async () => {
    const current = ++request.current;
    try {
      setIsLoading(true);
      setLoadError(false);
      const response = await clientPortalService.getDashboard();
      if (request.current === current) setData(response.data);
    } catch (error) {
      if (request.current !== current) return;
      setLoadError(true);
      setData(null);
      toast.error("Gagal mengambil dashboard client.", {
        description: error instanceof Error ? error.message : "Terjadi kesalahan pada server.",
      });
    } finally {
      if (request.current === current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    return () => { request.current++; };
  }, [loadDashboard]);

  const summary = data?.summary;
  const actions = summary ? portalPriorityActions(summary) : [];
  const metrics = summary ? [
    { title: "Project Aktif", value: summary.projects.active, description: `${summary.projects.total} total project`, icon: FolderKanban, url: "/portal/projects" },
    { title: "Pending Approval", value: summary.approvals.pending, description: "Menunggu tindakan client", icon: ShieldCheck, url: "/portal/approvals" },
    { title: "Deliverable Siap", value: summary.deliverables.readyForClient, description: "Siap ditinjau", icon: CheckCircle2, url: "/portal/projects" },
    { title: "Support Aktif", value: summary.support.open, description: "Ticket belum selesai", icon: Ticket, url: "/portal/support" },
  ] : [];

  return (
    <div className="min-w-0 space-y-5 p-3 sm:p-5 lg:p-6">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dashboard Client</h1>
          <p className="mt-1 break-words text-sm text-muted-foreground">{data ? `Selamat datang, ${data.contact.name} dari ${data.client.companyName}.` : "Ringkasan pekerjaan dan tagihan perusahaan Anda."}</p>
        </div>
        <Button variant="outline" onClick={() => void loadDashboard()} disabled={isLoading}><RefreshCw aria-hidden="true" className={isLoading ? "animate-spin motion-reduce:animate-none" : ""} /> Refresh</Button>
      </div>
      {isLoading ? <PortalState kind="loading" title="Memuat dashboard..." /> :
        loadError || !summary || !data ? <PortalState kind="error" title="Dashboard tidak tersedia" description="Data belum berhasil dimuat." onRetry={() => void loadDashboard()} /> : (
        <>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ title, value, description, icon: Icon, url }) => (
              <Link key={title} href={url} className="group min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Card size="sm" className="h-full min-w-0 gap-3 transition-colors group-hover:bg-muted/40">
                  <CardHeader className="flex min-w-0 flex-row items-center justify-between gap-2">
                    <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
                    <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="gap-1">
                    <span className="text-3xl font-semibold tabular-nums">{value}</span>
                    <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">{description}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <Card className="min-w-0">
              <CardHeader><CardTitle>Perlu perhatian</CardTitle><CardDescription>Approval dan tagihan yang membutuhkan tindakan.</CardDescription></CardHeader>
              <CardContent>
                {actions.length ? actions.map(action => (
                  <Link key={action.label} href={action.url} className="flex min-w-0 items-center gap-3 rounded-lg border p-3 hover:bg-muted/40">
                    <Badge variant="outline" className={portalStatusTone(action.tone) + " shrink-0 tabular-nums"}>{action.count}</Badge>
                    <span className="min-w-0 flex-1 text-sm font-medium">{action.label}</span>
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                )) : <PortalState kind="empty" title="Tidak ada approval atau tagihan tertunda" />}
              </CardContent>
            </Card>
            <Card className="min-w-0">
              <CardHeader className="flex flex-wrap items-center justify-between gap-2"><div><CardTitle>Ringkasan tagihan</CardTitle><CardDescription>Sisa tagihan perusahaan</CardDescription></div><ReceiptText aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" /></CardHeader>
              <CardContent className="gap-3">
                <p className="break-all text-2xl font-semibold tabular-nums">{formatCurrency(summary.invoices.outstandingAmount)}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm"><span>{summary.invoices.outstanding} belum lunas</span><span className="text-muted-foreground">{summary.invoices.overdue} lewat jatuh tempo</span></div>
                <Button variant="outline" asChild className="justify-between"><Link href="/portal/invoices">Lihat invoice <ArrowRight aria-hidden="true" /></Link></Button>
              </CardContent>
            </Card>
          </div>
          <Card className="min-w-0">
            <CardHeader className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><CardTitle>Project Terbaru</CardTitle><CardDescription>{summary.projects.completed} selesai dari {summary.projects.total} project.</CardDescription></div>
              <Button asChild variant="outline" size="sm"><Link href="/portal/projects">Lihat Semua <ArrowRight aria-hidden="true" /></Link></Button>
            </CardHeader>
            <CardContent>
              {data.recentProjects.length === 0 ? <PortalState kind="empty" title="Belum ada project" /> : (
                <div className="divide-y rounded-xl border">
                  {data.recentProjects.map(project => (
                    <Link href={`/portal/projects/${project.id}`} key={project.id} className="grid min-w-0 gap-3 p-3 hover:bg-muted/40 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><p className="break-words font-semibold">{project.name}</p><Badge variant="outline" className={portalStatusTone(project.status)}>{formatStatus(project.status)}</Badge></div>
                        <p className="mt-1 break-words text-xs text-muted-foreground">{project.projectCode} · {project.projectType} · {project.projectManager.name}</p>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground sm:justify-end"><span>{project._count.services} service · {project._count.deliverables} deliverable</span><ArrowRight aria-hidden="true" className="size-4 shrink-0" /></div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

function formatStatus(value: string) {
  return value.toLowerCase().split("_").map(item => item.charAt(0).toUpperCase() + item.slice(1)).join(" ");
}
