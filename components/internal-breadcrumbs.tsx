"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { getInternalBreadcrumbs, getInternalNavigation } from "@/lib/internal-navigation";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";

export function InternalBreadcrumbs({ permissions }: { permissions: string[] }) {
  const pathname = usePathname();
  const trail = getInternalBreadcrumbs(pathname, getInternalNavigation(permissions, AUTH_REFRESH_ENABLED));
  const current = trail[trail.length - 1];
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
      <span className="block truncate text-sm font-semibold lg:hidden" aria-current="page" title={current.title}>{current.title}</span>
      <ol className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
        {trail.map((crumb, index) => (
          <li key={index} className="flex min-w-0 items-center gap-2">
            {index > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
            {crumb.href
              ? <Link href={crumb.href} prefetch={false} title={crumb.title} className="truncate rounded-sm text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">{crumb.title}</Link>
              : <span aria-current="page" title={crumb.title} className="truncate font-semibold text-foreground">{crumb.title}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
