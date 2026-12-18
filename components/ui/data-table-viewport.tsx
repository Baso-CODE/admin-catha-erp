"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { Button } from "@/components/ui/button";
import { horizontalScrollState } from "@/lib/data-table-presentation";

type DataTableViewportProps = ComponentPropsWithoutRef<"div"> & {
  label?: string;
  stickyHeader?: boolean;
  scrollControls?: boolean;
};

/** A single native scroll region; table content, widths and events are untouched. */
export function DataTableViewport({
  label, stickyHeader = false, scrollControls = false,
  children, className, id, role, tabIndex, ...props
}: DataTableViewportProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const viewportId = id ?? (scrollControls ? generatedId : undefined);
  const [edges, setEdges] = useState(() => horizontalScrollState(0, 0, 0));

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => {
      const next = horizontalScrollState(element.scrollLeft, element.clientWidth, element.scrollWidth);
      setEdges(old =>
        old.overflow === next.overflow &&
        old.canScrollLeft === next.canScrollLeft &&
        old.canScrollRight === next.canScrollRight ? old : next,
      );
    };
    measure();
    element.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    return () => {
      element.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [scrollControls, children]);

  const scroll = (direction: -1 | 1) => {
    const element = viewport.current;
    if (!element) return;
    element.scrollBy({ left: direction * Math.max(80, element.clientWidth * 0.75), behavior: "auto" });
  };

  const accessibleName = props["aria-label"] ?? label ?? (edges.overflow || stickyHeader || scrollControls ? "Tabel data" : undefined);
  const region = (
    <div
      {...props}
      ref={viewport}
      id={viewportId}
      role={role ?? (accessibleName ? "region" : undefined)}
      aria-label={accessibleName}
      tabIndex={tabIndex ?? (edges.overflow || stickyHeader ? 0 : undefined)}
      className={cn(
        "relative w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain",
        accessibleName && "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        stickyHeader && "max-h-[min(68dvh,42rem)] overflow-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-20 [&_thead]:bg-card [&_thead]:shadow-[0_1px_0_hsl(var(--border))]",
        className,
      )}>
      {children}
    </div>
  );

  if (!scrollControls) return region;

  return (
    <div className="min-w-0 max-w-full">
      {edges.overflow && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b bg-muted/25 px-3 py-2">
          <p className="text-xs text-muted-foreground">Geser tabel untuk melihat kolom lainnya.</p>
          <div role="group" aria-label="Geser tabel" className="flex shrink-0 gap-1">
            <Button type="button" size="icon-sm" variant="outline" aria-label="Geser tabel ke kiri" aria-controls={viewportId} disabled={!edges.canScrollLeft} onClick={() => scroll(-1)}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
            <Button type="button" size="icon-sm" variant="outline" aria-label="Geser tabel ke kanan" aria-controls={viewportId} disabled={!edges.canScrollRight} onClick={() => scroll(1)}><ChevronRight className="size-4" aria-hidden="true" /></Button>
          </div>
        </div>
      )}
      {region}
    </div>
  );
}
