"use client";

import { portalStatusTone } from "../components/portal-presentation";

import { PortalState } from "../components/portal-state";

import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  ClientProjectItem,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PROJECT_STATUSES = [
  "DRAFT",
  "PLANNING",
  "IN_PROGRESS",
  "INTERNAL_REVIEW",
  "PENDING_CLIENT_APPROVAL",
  "CLIENT_REVISION",
  "APPROVED",
  "COMPLETED",
  "ON_HOLD",
  "CANCELLED",
] as const;

export function ClientProjectsPage() {
  const [projects, setProjects] = useState<ClientProjectItem[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const request = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadProjects = useCallback(async () => {
    const current = ++request.current;
    try {
      setIsLoading(true);
      setLoadError(false);

      const response = await clientPortalService.getProjects({
        search: debouncedSearch || undefined,
        status: status === "ALL" ? undefined : status,
        page,
        limit,
      });

      if (request.current !== current) return;

      setProjects(response.data);
      setTotal(response.meta.total);
      setTotalPages(response.meta.totalPages);
    } catch (error) {
      if (request.current !== current) return;
      setLoadError(true);
      toast.error("Gagal mengambil project.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      if (request.current === current) setIsLoading(false);
    }
  }, [debouncedSearch, status, page, limit]);

  useEffect(() => {
    void loadProjects();
    return () => { request.current++; };
  }, [loadProjects]);

  const handleStatusChange = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <div className="min-w-0 space-y-5 p-3 sm:p-5 lg:p-6">
      <div>
        <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">My Projects</h1>

        <p className="break-words text-sm text-muted-foreground">
          Lihat semua project perusahaan Anda beserta status dan progress-nya.
        </p>
      </div>

      <Card className="min-w-0 [--card-spacing:--spacing(4)] sm:[--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle>Projects</CardTitle>

          <CardDescription>{loadError || isLoading ? "—" : total} total project.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                aria-label="Cari project"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama atau kode project..."
                className="pl-9"
              />
            </div>

            <Select value={status} onValueChange={handleStatusChange}>
              <SelectTrigger aria-label="Filter status" className="w-full sm:w-56">
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>

                {PROJECT_STATUSES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {formatStatus(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? <PortalState kind="loading" title="Memuat project..." /> : loadError ? (
            <PortalState kind="error" title="Project tidak dapat dimuat" onRetry={() => void loadProjects()} />
          ) : projects.length === 0 ? <PortalState kind="empty" title="Project tidak ditemukan" /> : (
            <>
            <div className="grid gap-3 md:hidden">
              {projects.map(project => (
                <Link key={project.id} href={`/portal/projects/${project.id}`} className="block min-w-0 space-y-3 rounded-xl border bg-card p-3 hover:bg-muted/40">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0"><p className="break-words font-semibold">{project.name}</p><p className="mt-1 text-xs text-muted-foreground">{project.projectCode} · {project.projectType}</p></div>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div className="min-w-0"><dt className="text-xs text-muted-foreground">Project Manager</dt><dd className="break-words">{project.projectManager.name}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Layanan & Deliverable</dt><dd>{project._count.services} / {project._count.deliverables}</dd></div>
                    <div className="col-span-2"><dt className="text-xs text-muted-foreground">Periode</dt><dd>{formatDate(project.startDate)} – {formatDate(project.targetEndDate)}</dd></div>
                  </dl>
                  <span className="flex items-center gap-2 text-sm font-medium"><Eye aria-hidden="true" className="size-4" /> Lihat project</span>
                </Link>
              ))}
            </div>
          <div className="hidden min-w-0 rounded-lg border md:block">
            <Table scrollLabel="Daftar project" scrollControls className="min-w-max">
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Project Manager</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Deliverable</TableHead>
                  <TableHead>Periode</TableHead>
                  <TableHead className="w-16 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {projects.map((project) => (
                    <TableRow key={project.id}>
                      <TableCell>
                        <div className="font-medium">{project.name}</div>

                        <div className="text-xs text-muted-foreground">
                          {project.projectCode}
                        </div>
                      </TableCell>

                      <TableCell>{project.projectType}</TableCell>

                      <TableCell>
                        <ProjectStatusBadge status={project.status} />
                      </TableCell>

                      <TableCell>{project.projectManager.name}</TableCell>

                      <TableCell>{project._count.services}</TableCell>

                      <TableCell>{project._count.deliverables}</TableCell>

                      <TableCell>
                        <div className="text-sm">
                          {formatDate(project.startDate)}
                        </div>

                        <div className="text-xs text-muted-foreground">
                          s/d {formatDate(project.targetEndDate)}
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <Button size="icon" variant="ghost" asChild>
                          <Link href={`/portal/projects/${project.id}`} aria-label={`Lihat project ${project.name}`}>
                            <Eye aria-hidden="true" className="size-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
            </>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="break-words text-sm text-muted-foreground">
              {loadError ? "Data tidak tersedia" : `Halaman ${totalPages === 0 ? 0 : page} dari ${totalPages}`}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading || loadError}
                onClick={() => setPage((current) => Math.max(1, current - 1))}>
                <ChevronLeft className="size-4" />
                Sebelumnya
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || totalPages === 0 || isLoading || loadError}
                onClick={() => setPage((current) => current + 1)}>
                Selanjutnya
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ProjectStatusBadge({ status }: { status: string }) {
  const className = portalStatusTone(status);

  return (
    <Badge variant="outline" className={className}>
      {formatStatus(status)}
    </Badge>
  );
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
