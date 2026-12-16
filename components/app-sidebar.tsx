"use client";

import { TASK_PERMISSIONS } from "@/app/(internal-dashboard)/internal/tasks/components/task-permissions";
import { authService } from "@/app/services/auth.service";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";
import { ShieldCheck, BookOpen } from "lucide-react";
import { NavFavorites } from "@/components/nav-favorites";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavWorkspaces } from "@/components/nav-workspaces";
import { TeamSwitcher } from "@/components/team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  Building2Icon,
  ClipboardList,
  FolderKanbanIcon,
  HelpCircleIcon,
  LayoutDashboardIcon,
  LogOut,
  ReceiptTextIcon,
  Search,
  UsersIcon,
  WorkflowIcon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { SidebarSearch } from "./sidebar-search";

const data = {
  teams: [
    {
      name: "ERP Catha",
      logo: <Building2Icon />,
      plan: "Agency Operations",
    },
  ],

  navMain: [
    {
      title: "Overview",
      url: "/internal",
      icon: <LayoutDashboardIcon />,
      permission: null,
    },
    {
      title: "CRM & Leads",
      url: "/internal/crm",
      icon: <UsersIcon />,
      permission: "crm.lead.read",
    },
    {
      title: "Quotations",
      url: "/internal/quotations",
      icon: <ReceiptTextIcon />,
      permission: "crm.quotation.read",
    },

    {
      title: "Clients & Contracts",
      url: "/internal/clients",
      icon: <Building2Icon />,
      permission: "client.read",
    },

    {
      title: "Master Data & Workflow",
      url: "/internal/master-data",
      icon: <WorkflowIcon />,
      permission: "master.service.read",
    },

    {
      title: "Projects",
      url: "/internal/projects",
      icon: <FolderKanbanIcon />,
      permission: "project.read",
    },

    {
      title: "Task Management",
      url: "/internal/tasks",
      icon: <ClipboardList />,
      permission: TASK_PERMISSIONS.READ,
    },
    {
      title: "Documents & Knowledge Base",
      url: "/internal/knowledge",
      icon: <BookOpen />,
      permission: "knowledge.read",
    },
    {
      title: "Finance",
      url: "/internal/finance",
      icon: <ReceiptTextIcon />,
      permission: "invoice.read",
    },
  ],

  navSecondary: [
    {
      title: "Support Tickets",
      url: "/internal/support",
      icon: <HelpCircleIcon />,
      permission: "client.read",
    },
  ],

  favorites: [
    {
      name: "User Management",
      url: "/internal/users",
      emoji: "🛡️",
      permission: "admin.user.read",
    },

    {
      name: "Team Management",
      url: "/internal/teams",
      emoji: "👥",
      permission: "admin.team.read",
    },
    {
      name: "Role & Permission",
      url: "/internal/roles",
      emoji: "🔐",
      permission: "admin.role.read",
    },
    {
      name: "Audit Logs",
      url: "/internal/audit-logs",
      emoji: "📋",
      permission: "admin.audit.read",
    },
  ],

  workspaces: [
    {
      name: "Modul Operasional",
      emoji: "⚡",
      pages: [
        {
          name: "Daftar Klien",
          url: "/internal/clients",
          emoji: "👥",
          permission: "client.read",
        },
        {
          name: "Tracking Progress Task",
          url: "/internal/tasks",
          emoji: "📊",
          permission: TASK_PERMISSIONS.READ,
        },
        {
          name: "Invoice",
          url: "/internal/finance/invoices",
          emoji: "🧾",
          permission: "invoice.read",
        },
        {
          name: "Pembayaran",
          url: "/internal/finance/payments",
          emoji: "💰",
          permission: "payment.read",
        },
        {
          name: "AR Aging Report",
          url: "/internal/finance/aging",
          emoji: "📊",
          permission: "invoice.read",
        },
        {
          name: "Finance Reports",
          url: "/internal/finance/reports",
          emoji: "📑",
          permission: "invoice.read",
        },

        {
          name: "Revenue Report",
          url: "/internal/reports/revenue",
          emoji: "📊",
          permission: "invoice.read",
          requiredPermissions: ["invoice.read", "payment.read"],
        },

        {
          name: "Recurring Billing",
          url: "/internal/finance/recurring-billing",
          emoji: "🔄",
          permission: "recurring_billing.read",
        },

        {
          name: "Profitability",
          url: "/internal/finance/profitability",
          emoji: "📈",
          permission: "profitability.read",
        },
        {
          name: "Reporting & Analytics",
          url: "/internal/reports",
          emoji: "📊",
          permission: null,
          accessMode: "reporting" as const,
        },

        {
          name: "Project Report",
          url: "/internal/reports/projects",
          emoji: "📊",
          permission: "project.read",
        },

        {
          name: "Team Workload Report",
          url: "/internal/reports/team-workload",
          emoji: "👥",
          permission: "task.read",
        },

        {
          name: "Client KPI Report",
          url: "/internal/reports/clients",
          emoji: "📈",
          permission: "client.read",
        },
      ],
    },
  ],
};

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  permissions: string[];
}

export function AppSidebar({ permissions, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [searchOpen, setSearchOpen] = React.useState(false);

  const hasPermission = (permission?: string | null) => {
    if (!permission) return true;
    return permissions.includes(permission);
  };

  const canAccessMenu = (item: {
    permission?: string | null;
    requiredPermissions?: string[];
    accessMode?: "reporting";
  }) => {
    if (item.accessMode === "reporting") {
      return (
        permissions.includes("client.read") ||
        permissions.includes("project.read") ||
        permissions.includes("task.read") ||
        (permissions.includes("invoice.read") &&
          permissions.includes("payment.read"))
      );
    }

    if (item.requiredPermissions?.length) {
      return item.requiredPermissions.every((permission) =>
        permissions.includes(permission),
      );
    }

    return hasPermission(item.permission);
  };
  const navMain = data.navMain
    .filter((item) => hasPermission(item.permission))
    .map((item) => ({
      ...item,
      isActive:
        pathname === item.url ||
        (item.url !== "/internal" && pathname.startsWith(`${item.url}/`)),
    }));

  const navSecondary = data.navSecondary.filter((item) =>
    hasPermission(item.permission),
  );

  const favorites = data.favorites.filter((item) =>
    hasPermission(item.permission),
  );

  const workspaces = data.workspaces
    .map((workspace) => ({
      ...workspace,
      pages: workspace.pages.filter((page) => canAccessMenu(page)),
    }))
    .filter((workspace) => workspace.pages.length > 0);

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
    <Sidebar className="border-r-0" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => setSearchOpen(true)}
              tooltip="Cari menu"
              className="justify-start gap-3">
              <Search className="size-4" />

              <span className="flex-1 text-left">Cari Menu</span>

              <span className="text-xs text-muted-foreground">⌘K</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <NavMain items={navMain} />
      </SidebarHeader>

      <SidebarContent>
        <NavFavorites favorites={favorites} />
        <NavWorkspaces workspaces={workspaces} />
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <SidebarMenu>
          {AUTH_REFRESH_ENABLED && (
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => router.push("/internal/security")} isActive={pathname === "/internal/security"} tooltip="Security & Sessions" className="justify-start gap-3">
                <ShieldCheck className="size-4 shrink-0" />
                <span>Security & Sessions</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="w-full justify-start gap-3 text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive"
              tooltip="Keluar Sistem">
              <LogOut className="size-4 shrink-0" />
              <span>Keluar Sistem</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
      <SidebarSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        permissions={permissions}
      />
    </Sidebar>
  );
}
