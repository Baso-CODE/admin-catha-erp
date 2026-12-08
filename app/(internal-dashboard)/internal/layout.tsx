import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { SessionIdentity } from "@/components/session-identity";
import { TaskClientOptionsProvider } from "@/components/task-client-options";
import { AppSidebar } from "@/components/app-sidebar";
import { NotificationBell } from "@/components/notification-bell";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

export default async function InternalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireInternalUser();

  return (
    <TaskClientOptionsProvider key={user.id} permissions={user.permissions}>
    <SidebarProvider className="min-w-0 max-w-full">
      <SessionIdentity userId={user.id} />
      <div className="flex min-h-screen w-full min-w-0 max-w-full bg-background">
        <AppSidebar permissions={user.permissions} />

        <div className="flex w-0 min-w-0 flex-1 flex-col">
          <header className="flex h-16 w-full min-w-0 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <SidebarTrigger className="shrink-0" />

              <span className="truncate text-sm font-medium text-muted-foreground">
                Agency Operations Dashboard
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <NotificationBell />

              <span className="inline-flex max-w-40 items-center truncate rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                Role: {user.roles.join(", ")}
              </span>
            </div>
          </header>

          <main className="w-full min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
    </TaskClientOptionsProvider>
  );
}
