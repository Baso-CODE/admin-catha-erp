"use client";

import { authService } from "@/app/services/auth.service";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";
import { getActiveInternalNav, getInternalNavigation } from "@/lib/internal-navigation";
import { InternalSidebarNavigation, InternalSidebarSupport } from "@/components/internal-sidebar-navigation";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";
import { Building2Icon, LogOut, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useGlobalCommand } from "./global-command-provider";

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  permissions: string[];
}

export function AppSidebar({ permissions, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isMobile, setOpenMobile, state } = useSidebar();
  const offcanvasCollapsed = !isMobile && state === "collapsed" && (props.collapsible ?? "offcanvas") === "offcanvas";
  const {openCommand} = useGlobalCommand();
  const navigation = getInternalNavigation(permissions, AUTH_REFRESH_ENABLED);
  const activeHref = getActiveInternalNav(pathname, navigation)?.href;
  const support = navigation.find(group => group.id === "support");

  const closeMobile = () => { if (isMobile) setOpenMobile(false); };

  const handleLogout = async () => {
    try {
      await authService.logout();

      toast.success("Berhasil keluar dari sistem.");

      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Gagal keluar dari sistem.");
    }
  };

  return (
    <>
      <Sidebar className="border-sidebar-border" {...props}>
        <SidebarHeader inert={offcanvasCollapsed} className="shrink-0 gap-2 border-b border-sidebar-border p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild size="lg" tooltip="ERP Catha">
                <Link href="/internal" prefetch={false} onClick={closeMobile} title="ERP Catha">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                    <Building2Icon aria-hidden="true" />
                  </div>
                  <div className="grid min-w-0 flex-1 text-left">
                    <span className="truncate text-sm font-semibold text-foreground">ERP Catha</span>
                    <span className="truncate text-xs text-muted-foreground">Agency Operations</span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                onClick={() => openCommand()}
                tooltip="Pencarian global"
                aria-keyshortcuts="Control+K Meta+K"
                className="h-9 justify-start border border-sidebar-border bg-card gap-2">
                <Search className="size-4" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-left">Cari di ERP</span>
                <kbd className="hidden shrink-0 rounded border border-sidebar-border px-1 text-[10px] text-muted-foreground md:inline-flex">⌘/Ctrl K</kbd>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent inert={offcanvasCollapsed} className="min-h-0 overflow-y-auto py-1">
          <InternalSidebarNavigation groups={navigation} activeHref={activeHref} pathname={pathname} />
        </SidebarContent>

        <SidebarFooter inert={offcanvasCollapsed} className="shrink-0 border-t border-sidebar-border p-2">
          <InternalSidebarSupport group={support} activeHref={activeHref} pathname={pathname} />
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                type="button"
                onClick={handleLogout}
                className="w-full justify-start gap-3 text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive"
                tooltip="Keluar Sistem">
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                <span>Keluar Sistem</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
    </>
  );
}
