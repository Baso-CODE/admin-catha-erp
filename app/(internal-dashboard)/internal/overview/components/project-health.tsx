import { ArrowUpRight, FolderKanban } from "lucide-react";
import Link from "next/link";

import type { ProjectOverview } from "@/app/services/overview.service";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

interface ProjectHealthProps {
  data: ProjectOverview | null;
  loading: boolean;
}

export function ProjectHealth({ data, loading }: ProjectHealthProps) {
  const stats = [
    {
      label: "Active Projects",
      value: data?.summary.activeCount,
      className: "text-foreground",
    },
    {
      label: "Overdue",
      value: data?.summary.overdueCount,
      className: data?.summary.overdueCount ? "text-status-danger-foreground" : "text-foreground",
    },
    {
      label: "Due in 7 Days",
      value: data?.summary.upcomingCount,
      className: data?.summary.upcomingCount ? "text-status-warning-foreground" : "text-foreground",
    },
    {
      label: "On Hold",
      value: data?.summary.onHoldCount,
      className: "text-muted-foreground",
    },
  ];

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <FolderKanban
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            Project Health
          </CardTitle>

          <Link
            href="/internal/projects"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium hover:underline">
            Lihat project
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <CardDescription>
          Monitoring status dan target penyelesaian project.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5" aria-busy={loading}>
        {loading ? (
          <div role="status" aria-label="Memuat project health" className="h-44 animate-pulse rounded-lg bg-muted" />
        ) : !data ? (
          <p role="alert" className="py-8 text-center text-sm text-destructive">
            Gagal memuat Project Health.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="min-w-0 rounded-lg border bg-muted/25 p-3">
                  <p className="text-xs text-muted-foreground">{stat.label}</p>

                  <p
                    className={`mt-2 break-words text-2xl font-semibold tabular-nums ${stat.className}`}>
                    {stat.value ?? "—"}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-medium">
                Projects Requiring Attention
              </h3>

              {data.attentionProjects.length === 0 ? (
                <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                  Tidak ada project aktif yang melewati deadline atau jatuh
                  tempo dalam 7 hari.
                </p>
              ) : (
                <div className="divide-y">
                  {data.attentionProjects.map((project) => {
                    const isOverdue =
                      new Date(project.targetEndDate).getTime() <
                      new Date(data.period.todayStart).getTime();

                    return (
                      <div
                        key={project.id}
                        className="flex flex-wrap items-center gap-3 py-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <Link href={`/internal/projects/${encodeURIComponent(project.id)}`} prefetch={false} className="block break-words rounded-sm text-sm font-medium hover:text-brand-ink hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                            {project.name}
                          </Link>

                          <p className="truncate text-xs text-muted-foreground">
                            {project.client.companyName}
                            {" · "}
                            {project.projectManager.name}
                          </p>
                        </div>

                        <span className="text-xs text-muted-foreground">
                          {new Date(project.targetEndDate).toLocaleDateString(
                            "id-ID",
                            {
                              timeZone: "Asia/Jakarta",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </span>

                        <Badge
                          variant={isOverdue ? "status-danger" : "status-warning"}>
                          {isOverdue ? "Overdue" : "Due Soon"}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
