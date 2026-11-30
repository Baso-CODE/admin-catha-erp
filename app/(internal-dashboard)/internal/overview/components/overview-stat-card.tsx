import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface OverviewStatCardProps {
  title: string;
  value: string | number | null;
  description: string;
  icon: ReactNode;
  href: string;
  loading?: boolean;
}

export function OverviewStatCard({
  title,
  value,
  description,
  icon,
  href,
  loading = false,
}: OverviewStatCardProps) {
  return (
    <Card className="gap-3 py-5 shadow-none transition-colors hover:border-primary/50">
      <CardHeader className="flex flex-row items-center justify-between px-5">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>

        <div
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
          aria-hidden="true">
          {icon}
        </div>
      </CardHeader>

      <CardContent className="space-y-2 px-5">
        {loading ? (
          <div className="h-8 w-24 animate-pulse rounded bg-muted" />
        ) : (
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {value ?? "—"}
          </p>
        )}

        <p className="text-xs text-muted-foreground">{description}</p>

        <Link
          href={href}
          className="inline-flex items-center gap-1 text-xs font-medium hover:underline">
          Lihat detail
          <span className="sr-only"> {title}</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
