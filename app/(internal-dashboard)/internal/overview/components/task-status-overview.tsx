import type { TaskStatus } from "@/app/services/task.service";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const TASK_STATUS_CONFIG = [
  {
    status: "TODO",
    label: "Todo",
    color: "bg-zinc-400",
  },
  {
    status: "IN_PROGRESS",
    label: "In Progress",
    color: "bg-blue-500",
  },
  {
    status: "REVIEW",
    label: "Review",
    color: "bg-amber-500",
  },
  {
    status: "BLOCKED",
    label: "Blocked",
    color: "bg-red-500",
  },
  {
    status: "COMPLETED",
    label: "Completed",
    color: "bg-emerald-500",
  },
] as const;

export type TaskStatusCounts = Record<TaskStatus, number>;

interface TaskStatusOverviewProps {
  counts: TaskStatusCounts | null;
  loading: boolean;
}

export function TaskStatusOverview({
  counts,
  loading,
}: TaskStatusOverviewProps) {
  const total = counts
    ? Object.values(counts).reduce((sum, value) => sum + value, 0)
    : 0;

  const completionRate =
    counts && total > 0 ? Math.round((counts.COMPLETED / total) * 100) : 0;

  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Task Overview</CardTitle>
        <CardDescription>
          Distribusi seluruh task berdasarkan status.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {loading ? (
          <div className="h-40 animate-pulse rounded-lg bg-muted" />
        ) : !counts ? (
          <p className="text-sm text-muted-foreground">
            Gagal memuat statistik task.
          </p>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Tasks</p>
                <p className="text-3xl font-semibold">{total}</p>
              </div>

              <div className="text-right">
                <p className="text-2xl font-semibold">
                  {total > 0 ? `${completionRate}%` : "—"}
                </p>
                <p className="text-xs text-muted-foreground">Completion Rate</p>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="flex h-3 overflow-hidden rounded-full bg-muted">
              {TASK_STATUS_CONFIG.map((item) => (
                <div
                  key={item.status}
                  className={`${item.color} transition-all duration-500`}
                  style={{
                    width: `${
                      total > 0 ? (counts[item.status] / total) * 100 : 0
                    }%`,
                  }}
                />
              ))}
            </div>

            <div className="space-y-3">
              {TASK_STATUS_CONFIG.map((item) => (
                <div
                  key={item.status}
                  className="flex items-center gap-3 text-sm">
                  <span
                    aria-hidden="true"
                    className={`size-2.5 rounded-full ${item.color}`}
                  />

                  <span className="text-muted-foreground">{item.label}</span>

                  <span className="ml-auto font-medium tabular-nums">
                    {counts[item.status]}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
