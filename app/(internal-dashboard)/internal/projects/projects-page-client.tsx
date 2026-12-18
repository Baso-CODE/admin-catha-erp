"use client";

import { ProjectTable } from "./components/project-table";

interface ProjectsPageClientProps {
  permissions: string[];
}

export function ProjectsPageClient({ permissions }: ProjectsPageClientProps) {
  return (
    <div className="min-w-0 space-y-6">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
          Project Management
        </h1>

        <p className="text-sm text-muted-foreground">
          Kelola project client, project manager, status, dan service yang
          digunakan.
        </p>
      </div>

      <ProjectTable permissions={permissions} />
    </div>
  );
}
