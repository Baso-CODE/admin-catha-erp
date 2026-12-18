import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatOverviewCount, type OverviewTone } from "../dashboard-presentation";

interface OverviewStatCardProps {
  title: string;
  value: string | number | null;
  description: string;
  icon: ReactNode;
  href: string;
  loading?: boolean;
  error?: boolean;
  tone?: OverviewTone;
}

const styles = {
  neutral: { icon: "bg-primary/15 text-brand-ink", value: "text-foreground" },
  warning: { icon: "bg-status-warning text-status-warning-foreground", value: "text-status-warning-foreground" },
  danger: { icon: "bg-status-danger text-status-danger-foreground", value: "text-status-danger-foreground" },
};

export function OverviewStatCard({
  title, value, description, icon, href, loading = false, error = false, tone = "neutral",
}: OverviewStatCardProps) {
  const palette = styles[error || loading ? "neutral" : tone];
  return (
    <Card className="min-w-0 gap-3 py-4 shadow-none transition-colors hover:border-primary/50" aria-busy={loading}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 px-4">
        <CardTitle className="min-w-0 text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${palette.icon}`} aria-hidden="true">{icon}</div>
      </CardHeader>
      <CardContent className="space-y-2 px-4">
        {loading ? <div role="status" aria-label={`Memuat ${title}`} className="h-8 w-20 max-w-full animate-pulse rounded bg-muted" /> :
          <p className={`break-words text-3xl font-semibold tracking-tight tabular-nums ${palette.value}`}>{error ? "—" : formatOverviewCount(value)}</p>}
        <p className="text-xs text-muted-foreground">{description}</p>
        {error && <p className="text-xs text-destructive">Gagal dimuat</p>}
        <Link href={href} prefetch={false} className="inline-flex min-h-7 items-center gap-1 rounded-sm text-xs font-medium hover:text-brand-ink hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          Lihat detail<span className="sr-only"> {title}</span><ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
