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
      className: "text-destructive",
    },
    {
      label: "Due in 7 Days",
      value: data?.summary.upcomingCount,
      className: "text-amber-600 dark:text-amber-400",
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
        <div className="flex items-center justify-between gap-3">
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

      <CardContent className="space-y-5">
        {loading ? (
          <div className="h-44 animate-pulse rounded-lg bg-muted" />
        ) : !data ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Gagal memuat Project Health.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-lg border p-4">
                  <p className="text-xs text-muted-foreground">{stat.label}</p>

                  <p
                    className={`mt-2 text-2xl font-semibold tabular-nums ${stat.className}`}>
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
                          <p className="truncate text-sm font-medium">
                            {project.name}
                          </p>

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
                          variant="outline"
                          className={
                            isOverdue
                              ? "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400"
                              : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          }>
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
