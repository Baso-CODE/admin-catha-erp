import { cookies } from "next/headers";
import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { SessionIdentity } from "@/components/session-identity";
import { TaskClientOptionsProvider } from "@/components/task-client-options";
import { AppSidebar } from "@/components/app-sidebar";
import { NotificationBell } from "@/components/notification-bell";
import { GlobalCommandButtons, GlobalCommandProvider } from "@/components/global-command-provider";
import { InternalBreadcrumbs } from "@/components/internal-breadcrumbs";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export default async function InternalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireInternalUser();
  const sidebarDefaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";

  return (
    <TaskClientOptionsProvider key={user.id} permissions={user.permissions}>
    <SidebarProvider defaultOpen={sidebarDefaultOpen} className="min-w-0 max-w-full">
      <GlobalCommandProvider permissions={user.permissions}>
      <SessionIdentity userId={user.id} />
      <div className="flex min-h-dvh w-full min-w-0 max-w-full bg-background">
        <a href="#internal-main" className="sr-only z-[60] rounded-lg bg-card px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:ring-2 focus:ring-ring">Lewati navigasi</a>
        <AppSidebar permissions={user.permissions} />

        <div className="flex w-0 min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 w-full min-w-0 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:gap-4 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <SidebarTrigger className="shrink-0" aria-label="Buka atau tutup sidebar" />
              <div className="hidden h-5 w-px shrink-0 bg-border sm:block" aria-hidden="true" />
              <InternalBreadcrumbs permissions={user.permissions} />
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <GlobalCommandButtons />
              <NotificationBell />
              <span title={`Role: ${user.roles.join(", ")}`} className="sr-only max-w-28 items-center rounded-full sm:not-sr-only sm:inline-flex border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-brand-ink sm:max-w-40">
                <span className="truncate">Role: {user.roles.join(", ")}</span>
              </span>
            </div>
          </header>

          <main id="internal-main" tabIndex={-1} className="w-full min-w-0 max-w-full flex-1 scroll-mt-16 overflow-x-auto p-3 focus:outline-none sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
      </GlobalCommandProvider>
    </SidebarProvider>
    </TaskClientOptionsProvider>
  );
}
