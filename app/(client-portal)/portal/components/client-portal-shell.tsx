"use client";

import {
  BarChart3, Bell, CheckCircle2, ChevronRight, FileText, FolderKanban,
  Layers3, LayoutDashboard, LogOut, Menu, Receipt, ShieldCheck, Ticket, UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { authService } from "@/app/services/auth.service";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";
import { portalPageTitle, portalPathActive, visiblePortalNavigation } from "./portal-presentation";

interface PortalClient {
  companyName: string;
  clientCode: string;
  contactName: string;
  contactEmail: string;
}

const icons = {
  dashboard: LayoutDashboard, projects: FolderKanban, services: Layers3,
  approvals: CheckCircle2, documents: FileText, performance: BarChart3,
  invoices: Receipt, notifications: Bell, support: Ticket, profile: UserRound, security: ShieldCheck,
};

export function ClientPortalShell({ children, client }: { children: ReactNode; client: PortalClient }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutPending = useRef(false);

  const handleLogout = async () => {
    if (logoutPending.current) return;
    logoutPending.current = true;
    try {
      setIsLoggingOut(true);
      await authService.logout();
      toast.success("Berhasil keluar dari portal.");
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Gagal keluar dari portal.");
    } finally {
      logoutPending.current = false;
      setIsLoggingOut(false);
    }
  };

  const navigationProps = { pathname, client, onLogout: handleLogout, isLoggingOut };

  return (
    <div className="min-h-dvh min-w-0 bg-muted/30">
      <a href="#portal-main" className="sr-only z-[60] rounded-lg bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:ring-2 focus:ring-ring">Lewati navigasi</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-background lg:flex">
        <PortalNavigation {...navigationProps} />
      </aside>

      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex min-h-14 min-w-0 items-center justify-between gap-3 border-b bg-background px-3 py-2 sm:px-5 lg:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="shrink-0 lg:hidden">
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Buka navigasi portal"><Menu aria-hidden="true" className="size-5" /></Button>
                </SheetTrigger>
                <SheetContent side="left" className="gap-0 p-0 data-[side=left]:w-[min(90vw,19rem)]">
                  <SheetHeader className="sr-only">
                    <SheetTitle>Menu Client Portal</SheetTitle>
                    <SheetDescription>Halaman dan pengaturan akun client.</SheetDescription>
                  </SheetHeader>
                  <PortalNavigation {...navigationProps} onNavigate={() => setOpen(false)} mobile />
                </SheetContent>
              </Sheet>
            </div>
            <div className="min-w-0 lg:hidden">
              <p className="truncate text-sm font-semibold">{client.companyName}</p>
              <p className="truncate text-xs text-muted-foreground">{portalPageTitle(pathname)}</p>
            </div>
            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
              <Link href="/portal" className="shrink-0 text-muted-foreground hover:text-foreground">Client Portal</Link>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate font-medium">{portalPageTitle(pathname)}</span>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Button asChild variant="ghost" size="icon" aria-label="Notifikasi">
              <Link href="/portal/notifications" aria-label="Notifikasi"><Bell aria-hidden="true" className="size-5" /></Link>
            </Button>
            <Link href="/portal/profile" className="hidden min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 hover:bg-muted sm:flex">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-foreground"><UserRound aria-hidden="true" className="size-4" /></div>
              <div className="max-w-36 min-w-0"><p className="truncate text-xs font-semibold">{client.contactName}</p><p className="truncate text-xs text-muted-foreground">{client.clientCode}</p></div>
            </Link>
          </div>
        </header>
        <main id="portal-main" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[96rem] scroll-mt-16 overflow-x-auto focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}

function PortalNavigation({ pathname, client, onNavigate, onLogout, isLoggingOut, mobile = false }: {
  pathname: string; client: PortalClient; onNavigate?: () => void;
  onLogout: () => void | Promise<void>; isLoggingOut: boolean; mobile?: boolean;
}) {
  const navigation = visiblePortalNavigation(AUTH_REFRESH_ENABLED);
  const groups = [...new Set(navigation.map(item => item.group))];
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className={`shrink-0 border-b px-4 py-4 ${mobile ? "pr-14" : ""}`}>
        <Link href="/portal" onClick={onNavigate} className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground">C</div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Catha Client Portal</p>
            <p className="truncate text-xs text-muted-foreground" title={client.companyName}>{client.companyName}</p>
          </div>
        </Link>
      </div>
      <nav aria-label="Menu portal" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4">
        {groups.map(group => (
          <div key={group} className="space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">{group}</p>
            {navigation.filter(item => item.group === group).map(item => {
              const Icon = icons[item.icon];
              const active = portalPathActive(pathname, item.url);
              return (
                <Button key={item.url} variant="ghost" asChild className={`h-10 w-full justify-start gap-3 px-3 font-medium ${active ? "bg-primary/15 text-foreground hover:bg-primary/20" : "text-muted-foreground hover:text-foreground"}`}>
                  <Link href={item.url} onClick={onNavigate} aria-current={pathname === item.url ? "page" : active ? "location" : undefined}>
                    <Icon aria-hidden="true" className="size-4 shrink-0" /> <span className="truncate">{item.title}</span>
                  </Link>
                </Button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t px-3 py-3">
        <div className="min-w-0 px-2 pb-2">
          <p className="truncate text-sm font-medium">{client.contactName}</p>
          <p className="truncate text-xs text-muted-foreground" title={client.contactEmail}>{client.contactEmail}</p>
        </div>
        <Button variant="ghost" className="w-full justify-start gap-3 text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={isLoggingOut} onClick={() => void onLogout()}>
          <LogOut aria-hidden="true" className="size-4" /> {isLoggingOut ? "Keluar..." : "Keluar Portal"}
        </Button>
      </div>
    </div>
  );
}
