"use client";

import { ArrowLeft, ListChecks, Pencil } from "lucide-react";
import Link from "next/link";

import { ProjectItem } from "@/app/services/project.service";
import { PermissionGuard } from "@/components/shared/permission-guard";
import { Button } from "@/components/ui/button";
import { EditProjectModal } from "../../components/edit-project-modal";
import { ProjectStatusBadge } from "../../components/project-status-badge";
import { canOpenProjectTasks, projectTaskHref } from "../../project-workspace-presentation";

interface ProjectHeaderProps {
  project: ProjectItem;
  permissions: string[];
  onRefresh?: () => void | Promise<void>;
}

export function ProjectHeader({
  project,
  permissions,
  onRefresh,
}: ProjectHeaderProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 sm:p-5 xl:flex-row xl:items-start xl:justify-between">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Button variant="outline" size="icon" asChild>
          <Link href="/internal/projects" aria-label="Kembali ke daftar project">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="min-w-0 wrap-anywhere text-2xl font-semibold tracking-tight">
              {project.name}
            </h1>

            <ProjectStatusBadge status={project.status} />
          </div>

          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {project.projectCode}
          </p>

          <div className="mt-2 flex min-w-0 flex-wrap gap-x-4 gap-y-1 wrap-anywhere text-sm text-muted-foreground">
            <span>{project.projectType}</span>

            {project.client?.companyName && (
              <span>Client: {project.client.companyName}</span>
            )}

            {project.projectManager?.name && (
              <span>PM: {project.projectManager.name}</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 empty:hidden">
      {permissions.includes("project.read") && (
        <Button asChild variant="outline">
          <Link href="/internal/user-guide/projects#detail-project" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link>
        </Button>
      )}
      {canOpenProjectTasks(permissions) && (
        <Button variant="outline" asChild><Link href={projectTaskHref(project.id)} prefetch={false}><ListChecks className="size-4" aria-hidden="true" /> Buka Task</Link></Button>
      )}
      <PermissionGuard permissions={permissions} required="project.update">
        <EditProjectModal
          item={project}
          onSuccess={onRefresh}
          trigger={
            <Button variant="outline">
              <Pencil className="size-4" />
              Edit Project
            </Button>
          }
        />
      </PermissionGuard>
      </div>
    </div>
  );
}
