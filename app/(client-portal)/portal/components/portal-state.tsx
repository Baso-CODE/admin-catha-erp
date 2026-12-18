"use client";

import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PortalState({ kind, title, description, onRetry }: {
  kind: "loading" | "error" | "empty";
  title: string;
  description?: string;
  onRetry?: () => void;
}) {
  const Icon = kind === "loading" ? Loader2 : kind === "error" ? AlertCircle : Inbox;
  return (
    <div role={kind === "error" ? "alert" : "status"} className="flex min-w-0 flex-col items-center gap-3 rounded-xl border border-dashed bg-card/50 px-4 py-8 text-center">
      <div className="flex size-10 items-center justify-center rounded-xl bg-muted">
        <Icon aria-hidden="true" className={kind === "loading" ? "size-5 animate-spin motion-reduce:animate-none text-muted-foreground" : kind === "error" ? "size-5 text-destructive" : "size-5 text-muted-foreground"} />
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {onRetry && <Button type="button" variant="outline" size="sm" onClick={onRetry}><RefreshCw aria-hidden="true" /> Coba lagi</Button>}
    </div>
  );
}
