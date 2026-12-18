"use client";

import { portalStatusTone } from "../../components/portal-presentation";

import { PortalState } from "../../components/portal-state";

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  ClientProjectDetail,
  clientPortalService,
} from "@/app/services/client-portal.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ClientProjectDetailPageProps {
  projectId: string;
}

export function ClientProjectDetailPage({
  projectId,
}: ClientProjectDetailPageProps) {
  const [project, setProject] = useState<ClientProjectDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const request = useRef(0);

  async function openDeliverableFile(id: string) {
    try {
      const response = await clientPortalService.getDeliverableDownloadUrl(id);

      window.location.assign(response.data.url);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal mengakses file deliverable.",
      );
    }
  }
  const loadProject = useCallback(async () => {
    const current = ++request.current;
    try {
      setIsLoading(true);
      setLoadError(false);

      const response = await clientPortalService.getProjectById(projectId);

      if (request.current !== current) return;

      setProject(response.data);
    } catch (error) {
      if (request.current !== current) return;
      setLoadError(true);
      toast.error("Gagal mengambil detail project.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      if (request.current === current) setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadProject();
    return () => { request.current++; };
  }, [loadProject]);

  if (isLoading) {
    return <div className="p-3 sm:p-5 lg:p-6"><PortalState kind="loading" title="Memuat detail project..." /></div>;
  }

  if (loadError || !project) {
    return <div className="p-3 sm:p-5 lg:p-6"><PortalState kind="error" title="Detail project tidak dapat dimuat" onRetry={() => void loadProject()} /></div>;
  }

  return (
    <div className="min-w-0 space-y-5 p-3 sm:p-5 lg:p-6">
      <Button variant="ghost" size="sm" asChild className="-ml-3">
        <Link href="/portal/projects">
          <ArrowLeft className="mr-2 size-4" />
          Kembali ke Project
        </Link>
      </Button>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">
              {project.name}
            </h1>

            <ProjectStatusBadge status={project.status} />
          </div>

          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {project.projectCode}
          </p>

          <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
            {project.description || "Tidak ada deskripsi project."}
          </p>
        </div>

        <Badge variant="outline">{project.projectType}</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <InfoCard
          title="Project Manager"
          value={project.projectManager.name}
          description={project.projectManager.email}
          icon={UserRound}
        />

        <InfoCard
          title="Mulai Project"
          value={formatDate(project.startDate)}
          description="Tanggal mulai"
          icon={CalendarDays}
        />

        <InfoCard
          title="Target Selesai"
          value={formatDate(project.targetEndDate)}
          description="Target penyelesaian"
          icon={Clock3}
        />

        <InfoCard
          title="Deliverables"
          value={String(project._count.deliverables)}
          description={`${project._count.services} service aktif`}
          icon={FileText}
        />
      </div>

      <Card className="min-w-0 [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>Services</CardTitle>
          <CardDescription>
            Layanan yang sedang dikerjakan dalam project ini.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {project.services.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Belum ada service pada project ini.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {project.services.map((service) => (
                <div key={service.id} className="rounded-xl border p-4">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">
                        {service.masterService.name}
                      </p>

                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {service.masterService.code}
                      </p>
                    </div>

                    <ServiceStatusBadge status={service.status} />
                  </div>

                  <p className="mt-3 text-sm text-muted-foreground">
                    {service.masterService.description ||
                      "Tidak ada deskripsi service."}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Mulai</p>

                      <p>
                        {service.startDate
                          ? formatDate(service.startDate)
                          : "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground">Selesai</p>

                      <p>
                        {service.endDate ? formatDate(service.endDate) : "-"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0 [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>Deliverables</CardTitle>

          <CardDescription>
            Hasil pekerjaan yang tersedia untuk project ini.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {project.deliverables.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Belum ada deliverable.
            </div>
          ) : (
            <div className="space-y-3">
              {project.deliverables.map((deliverable) => (
                <div
                  key={deliverable.id}
                  className="flex flex-col gap-4 rounded-xl border p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-lg bg-muted p-2">
                      <FileText className="size-5" />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{deliverable.name}</p>

                        <Badge variant="outline">v{deliverable.version}</Badge>

                        <DeliverableStatusBadge status={deliverable.status} />
                      </div>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {deliverable.description ||
                          "Tidak ada deskripsi deliverable."}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                        <span>Dibuat {formatDate(deliverable.createdAt)}</span>

                        {deliverable.dueDate && (
                          <span>Due {formatDate(deliverable.dueDate)}</span>
                        )}

                        {deliverable.approvedAt && (
                          <span>
                            Approved {formatDate(deliverable.approvedAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {deliverable.hasFile && (
                    <Button
                      variant="outline"
                      onClick={() => void openDeliverableFile(deliverable.id)}>
                      <FileText className="mr-2 size-4" />
                      Unduh File
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface InfoCardProps {
  title: string;
  value: string;
  description: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
}

function InfoCard({ title, value, description, icon: Icon }: InfoCardProps) {
  return (
    <Card className="min-w-0 [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(6)]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>

        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>

      <CardContent>
        <div className="break-words text-lg font-semibold">{value}</div>

        <p className="break-words text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

function ProjectStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={getStatusClass(status)}>
      {formatStatus(status)}
    </Badge>
  );
}

function ServiceStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={getStatusClass(status)}>
      {formatStatus(status)}
    </Badge>
  );
}

function DeliverableStatusBadge({ status }: { status: string }) {
  const icon =
    status === "APPROVED" ? <CheckCircle2 className="mr-1 size-3" /> : null;

  return (
    <Badge variant="outline" className={getStatusClass(status)}>
      {icon}
      {formatStatus(status)}
    </Badge>
  );
}

function getStatusClass(status: string) {
  return portalStatusTone(status);
}

function formatStatus(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
    .join(" ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
