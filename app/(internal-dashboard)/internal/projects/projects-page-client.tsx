"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProjectTable } from "./components/project-table";

interface ProjectsPageClientProps {
  permissions: string[];
}

export function ProjectsPageClient({ permissions }: ProjectsPageClientProps) {
  return (
    <div className="min-w-0 space-y-6">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
            Project Management
          </h1>

          <p className="text-sm text-muted-foreground">
            Kelola project client, project manager, status, dan service yang
            digunakan.
          </p>
        </div>
        {permissions.includes("project.read") && (
          <Button asChild variant="outline">
            <Link href="/internal/user-guide/projects" prefetch={false}>Lihat Panduan</Link>
          </Button>
        )}
      </div>

      <ProjectTable permissions={permissions} />
    </div>
  );
}
