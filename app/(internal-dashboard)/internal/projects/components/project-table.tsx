"use client";

import {
  ExternalLink,
  LayoutGrid,
  Table2,
  Eye,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

import {
  ProjectItem,
  ProjectStatus,
  projectService,
} from "@/app/services/project.service";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

import { PermissionGuard } from "@/components/shared/permission-guard";
import { useDebounce } from "@/hooks/useDebounce";
import Link from "next/link";
import { ConfirmDeleteDialog } from "../../crm/[id]/components/confirm-delete-dialog";
import { CreateProjectModal } from "./create-project-modal";
import { EditProjectModal } from "./edit-project-modal";
import { ProjectDetailModal } from "./project-detail-modal";
import { ProjectStatusBadge } from "./project-status-badge";
import { resolveProjectView, type ProjectViewPreference } from "../project-workspace-presentation";

// Auto follows the viewport; explicit view choices remain selected until reset to Auto.
const projectWideQuery = "(min-width: 1280px)";
function subscribeWide(listener: () => void) {
  const query = window.matchMedia(projectWideQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
function readWide() { return window.matchMedia(projectWideQuery).matches; }
function serverWide() { return false; }

interface ProjectTableProps {
  permissions: string[];
}

export function ProjectTable({ permissions }: ProjectTableProps) {
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [total, setTotal] = useState(0);
  const [preference, setPreference] = useState<ProjectViewPreference>("auto");
  const wide = useSyncExternalStore(subscribeWide, readWide, serverWide);
  const view = resolveProjectView(preference, wide);
  const request = useRef(0);

  const debouncedSearch = useDebounce(search, 500);

  const loadData = useCallback(async () => {
    const revision = ++request.current;
    try {
      setIsLoading(true);
      setLoadError(false);

      const response = await projectService.getAll({
        search: debouncedSearch || undefined,
        status: status === "all" ? undefined : (status as ProjectStatus),
        page,
        limit: 10,
      });

      if (revision !== request.current) return;
      setItems(response.data);
      setTotal(response.meta.total);
      setTotalPages(response.meta.totalPages || 1);
    } catch (error) {
      if (revision !== request.current) return;
      setLoadError(true);
      toast.error("Gagal mengambil project.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      if (revision === request.current) setIsLoading(false);
    }
  }, [debouncedSearch, status, page]);

  useEffect(() => {
    void loadData();
    return () => { request.current += 1; };
  }, [loadData, refreshKey]);

  const refreshProjects = useCallback(async () => {
    setRefreshKey((value) => value + 1);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  const handleDelete = async (id: string) => {
    try {
      await projectService.remove(id);

      toast.success("Project berhasil dihapus.");

      await refreshProjects();
    } catch (error) {
      toast.error("Gagal menghapus project.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-3 sm:p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Cari project"
              placeholder="Cari project..."
              className="pl-9"
            />
          </div>

          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger aria-label="Filter status project" className="w-full min-w-0 sm:w-56">
              <SelectValue placeholder="Status" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="PLANNING">Planning</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="INTERNAL_REVIEW">Internal Review</SelectItem>
              <SelectItem value="PENDING_CLIENT_APPROVAL">
                Pending Client Approval
              </SelectItem>
              <SelectItem value="CLIENT_REVISION">Client Revision</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="ON_HOLD">On Hold</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <PermissionGuard permissions={permissions} required="project.create">
          <CreateProjectModal onSuccess={refreshProjects} />
        </PermissionGuard>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">
          {isLoading ? "Memuat project..." : loadError ? "Data project tidak tersedia" : `${total} project ditemukan`}
        </p>
        <div role="group" aria-label="Tampilan project" className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-1">
          <Button size="sm" variant={preference === "auto" ? "secondary" : "ghost"} aria-pressed={preference === "auto"} type="button" onClick={() => setPreference("auto")}>Auto</Button>
          <Button size="sm" variant={preference === "table" ? "secondary" : "ghost"} aria-pressed={preference === "table"} type="button" onClick={() => setPreference("table")}><Table2 className="size-4" aria-hidden="true" /> Tabel</Button>
          <Button size="sm" variant={preference === "cards" ? "secondary" : "ghost"} aria-pressed={preference === "cards"} type="button" onClick={() => setPreference("cards")}><LayoutGrid className="size-4" aria-hidden="true" /> Kartu</Button>
        </div>
      </div>

      <div className="min-w-0" aria-busy={isLoading}>
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Memuat daftar project">
            {[1, 2, 3].map((n) => <div key={n} className="h-36 motion-safe:animate-pulse rounded-xl border bg-muted/40" />)}
          </div>
        ) : loadError ? (
          <div role="alert" className="space-y-3 rounded-xl border bg-card p-6 text-center">
            <h2 className="font-semibold">Gagal memuat project</h2>
            <Button variant="outline" onClick={() => void refreshProjects()}>Coba lagi</Button>
          </div>
        ) : items.length === 0 ? (
          <div className="space-y-3 rounded-xl border border-dashed p-6 text-center">
            <h2 className="font-medium">Project tidak ditemukan</h2>
            <p className="text-sm text-muted-foreground">{search || status !== "all" ? "Coba ubah pencarian atau status project." : "Belum ada project pada halaman ini."}</p>
            {(search || status !== "all") && <Button variant="outline" onClick={() => { setSearch(""); setStatus("all"); setPage(1); }}>Reset filter</Button>}
          </div>
        ) : view === "cards" ? (
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {items.map((item) => (
              <article key={item.id} className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs">
                <div className="flex min-w-0 items-start gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-mono text-xs text-muted-foreground">{item.projectCode}</p>
                    <Link href={`/internal/projects/${item.id}`} prefetch={false} className="block wrap-anywhere font-semibold hover:text-brand-ink hover:underline">{item.name}</Link>
                    <p className="wrap-anywhere text-xs text-muted-foreground">{item.projectType}</p>
                  </div>
                  <ProjectActions item={item} permissions={permissions} onRefresh={refreshProjects} onDelete={handleDelete} />
                </div>
                <ProjectStatusBadge status={item.status} />
                <dl className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,130px),1fr))] gap-3 border-t pt-3 text-sm">
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">Client</dt><dd className="mt-1 wrap-anywhere font-medium">{item.client?.companyName ?? "—"}</dd></div>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">Project Manager</dt><dd className="mt-1 wrap-anywhere">{item.projectManager?.name ?? "—"}</dd>{item.projectManager?.email && <dd className="wrap-anywhere text-xs text-muted-foreground">{item.projectManager.email}</dd>}</div>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">Periode</dt><dd className="mt-1">{formatDate(item.startDate)}<span className="block text-xs text-muted-foreground">s/d {formatDate(item.targetEndDate)}</span></dd></div>
                  <div><dt className="text-xs text-muted-foreground">Services</dt><dd className="mt-1 font-medium tabular-nums">{item._count?.services ?? 0}</dd></div>
                </dl>
                <Link href={`/internal/projects/${item.id}`} prefetch={false} className="mt-auto inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">Lihat Detail <ExternalLink className="size-3.5" aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        ) : (
        <div className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs">
          <Table stickyHeader scrollControls
            containerProps={{
              role: "region",
              "aria-label": "Daftar project, dapat digeser secara horizontal",
              tabIndex: 0,
              className: "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            }}>
            <TableHeader className="bg-muted/60">
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Project Manager</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Services</TableHead>
                <TableHead className="w-16 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="min-w-48 max-w-72 whitespace-normal break-words py-3">
                      <div>
                        <Link
                          href={`/internal/projects/${item.id}`}
                          className="font-semibold hover:text-brand-ink hover:underline">
                          {item.name}
                        </Link>

                        <p className="font-mono text-xs text-muted-foreground">
                          {item.projectCode}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {item.projectType}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell className="max-w-64 whitespace-normal wrap-anywhere">{item.client?.companyName ?? "-"}</TableCell>

                    <TableCell>
                      <div>
                        <p className="text-sm">
                          {item.projectManager?.name ?? "-"}
                        </p>

                        {item.projectManager?.email && (
                          <p className="text-xs text-muted-foreground">
                            {item.projectManager.email}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm">
                        <p>{formatDate(item.startDate)}</p>
                        <p className="text-xs text-muted-foreground">
                          s/d {formatDate(item.targetEndDate)}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <ProjectStatusBadge status={item.status} />
                    </TableCell>

                    <TableCell className="tabular-nums">{item._count?.services ?? 0}</TableCell>

                    <TableCell className="text-right">
                      <ProjectActions item={item} permissions={permissions} onRefresh={refreshProjects} onDelete={handleDelete} />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Halaman {page}{loadError ? "" : ` dari ${totalPages}`}
        </p>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading || page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}>
            Sebelumnya
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={isLoading || page >= totalPages}
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }>
            Selanjutnya
          </Button>
        </div>
      </div>
    </div>
  );
}

interface ProjectActionsProps {
  item: ProjectItem;
  permissions: string[];
  onRefresh: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function ProjectActions({ item, permissions, onRefresh, onDelete }: ProjectActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Aksi project ${item.name}`}>
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="min-w-44 border bg-popover p-1 shadow-lg">
        <ProjectDetailModal
          item={item}
          trigger={
            <DropdownMenuItem
              onSelect={(event) => event.preventDefault()}>
              <Eye className="mr-2 size-4" />
              Quick Detail
            </DropdownMenuItem>
          }
        />

        <DropdownMenuItem asChild>
          <Link href={`/internal/projects/${item.id}`}>
            <ExternalLink className="mr-2 size-4" />
            Lihat Detail Lengkap
          </Link>
        </DropdownMenuItem>

        <PermissionGuard
          permissions={permissions}
          required="project.update">
          <EditProjectModal
            item={item}
            onSuccess={onRefresh}
            trigger={
              <DropdownMenuItem
                onSelect={(event) => event.preventDefault()}>
                <Pencil className="mr-2 size-4" />
                Edit Project
              </DropdownMenuItem>
            }
          />
        </PermissionGuard>

        <PermissionGuard
          permissions={permissions}
          required="project.delete">
          <ConfirmDeleteDialog
            title="Hapus Project"
            description={`Project "${item.name}" akan dihapus. Tindakan ini tidak dapat dibatalkan.`}
            onConfirm={() => onDelete(item.id)}
            trigger={
              <DropdownMenuItem
                onSelect={(event) => event.preventDefault()}
                className="text-destructive focus:text-destructive">
                <Trash2 className="mr-2 size-4" />
                Hapus Project
              </DropdownMenuItem>
            }
          />
        </PermissionGuard>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
