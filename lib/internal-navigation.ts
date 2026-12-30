// Internal shell navigation metadata only. Server route/API authorization remains authoritative.
export type InternalNavIconKey =
  | "overview"
  | "users"
  | "receipt"
  | "building"
  | "workflow"
  | "projects"
  | "tasks"
  | "knowledge"
  | "finance"
  | "payment"
  | "chart"
  | "document"
  | "recurring"
  | "trend"
  | "shield"
  | "team"
  | "lock"
  | "audit"
  | "support";

export interface InternalNavItem {
  title: string;
  href: string;
  icon: InternalNavIconKey;
  permission?: string;
  requiredPermissions?: readonly string[];
  reporting?: boolean;
  requiresSessionRefresh?: boolean;
  aliases?: readonly string[];
}
export interface InternalNavGroup {
  id:
    | "overview"
    | "clients"
    | "operations"
    | "finance"
    | "reports"
    | "admin"
    | "support";
  label: string;
  icon?: InternalNavIconKey;
  collapsible?: boolean;
  items: readonly InternalNavItem[];
}

const groups: readonly InternalNavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        title: "Overview",
        href: "/internal",
        icon: "overview",
        aliases: ["Dashboard", "Agency Operations"],
      },
    ],
  },
  {
    id: "clients",
    label: "Client & CRM",
    items: [
      {
        title: "CRM & Leads",
        href: "/internal/crm",
        icon: "users",
        permission: "crm.lead.read",
      },
      {
        title: "Quotations",
        href: "/internal/quotations",
        icon: "receipt",
        permission: "crm.quotation.read",
      },
      {
        title: "Clients & Contracts",
        href: "/internal/clients",
        icon: "building",
        permission: "client.read",
        aliases: ["Daftar Klien"],
      },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    items: [
      {
        title: "Master Data & Workflow",
        href: "/internal/master-data",
        icon: "workflow",
        permission: "master.service.read",
      },
      {
        title: "Projects",
        href: "/internal/projects",
        icon: "projects",
        permission: "project.read",
        aliases: ["Projects Management"],
      },
      {
        title: "Task Management",
        href: "/internal/tasks",
        icon: "tasks",
        permission: "task.read",
        aliases: ["Tracking Progress Task"],
      },
      {
        title: "Documents & Knowledge Base",
        href: "/internal/knowledge",
        icon: "knowledge",
        permission: "knowledge.read",
      },
    ],
  },
  {
    id: "finance",
    label: "Finance & Billing",
    icon: "finance",
    collapsible: true,
    items: [
      {
        title: "Finance Overview",
        href: "/internal/finance",
        icon: "finance",
        permission: "invoice.read",
        aliases: ["Finance & Invoices"],
      },
      {
        title: "Invoice",
        href: "/internal/finance/invoices",
        icon: "receipt",
        permission: "invoice.read",
      },
      {
        title: "Pembayaran",
        href: "/internal/finance/payments",
        icon: "payment",
        permission: "payment.read",
      },
      {
        title: "AR Aging Report",
        href: "/internal/finance/aging",
        icon: "chart",
        permission: "invoice.read",
      },
      {
        title: "Finance Reports",
        href: "/internal/finance/reports",
        icon: "document",
        permission: "invoice.read",
      },
      {
        title: "Recurring Billing",
        href: "/internal/finance/recurring-billing",
        icon: "recurring",
        permission: "recurring_billing.read",
      },
      {
        title: "Profitability",
        href: "/internal/finance/profitability",
        icon: "trend",
        permission: "profitability.read",
      },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: "chart",
    collapsible: true,
    items: [
      {
        title: "Reporting & Analytics",
        href: "/internal/reports",
        icon: "chart",
        reporting: true,
      },
      {
        title: "Revenue Report",
        href: "/internal/reports/revenue",
        icon: "trend",
        requiredPermissions: ["invoice.read", "payment.read"],
      },
      {
        title: "Project Report",
        href: "/internal/reports/projects",
        icon: "projects",
        permission: "project.read",
      },
      {
        title: "Team Workload Report",
        href: "/internal/reports/team-workload",
        icon: "team",
        permission: "task.read",
      },
      {
        title: "Client KPI Report",
        href: "/internal/reports/clients",
        icon: "chart",
        permission: "client.read",
      },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    icon: "shield",
    collapsible: true,
    items: [
      {
        title: "User Management",
        href: "/internal/users",
        icon: "users",
        permission: "admin.user.read",
      },
      {
        title: "Team Management",
        href: "/internal/teams",
        icon: "team",
        permission: "admin.team.read",
      },
      {
        title: "Role & Permission",
        href: "/internal/roles",
        icon: "lock",
        permission: "admin.role.read",
      },
      {
        title: "Audit Logs",
        href: "/internal/audit-logs",
        icon: "audit",
        permission: "admin.audit.read",
      },
    ],
  },
  {
    id: "support",
    label: "Support",
    items: [
      {
        title: "Panduan Pengguna",
        href: "/internal/user-guide",
        icon: "knowledge",
        aliases: ["User Guide", "Tutorial", "Panduan ERP"],
      },
      {
        title: "Support Tickets",
        href: "/internal/support",
        icon: "support",
        permission: "client.read",
      },
      {
        title: "Security & Sessions",
        href: "/internal/security",
        icon: "shield",
        requiresSessionRefresh: true,
      },
    ],
  },
];

export function canShowInternalNav(
  item: InternalNavItem,
  permissions: readonly string[],
  sessionRefreshEnabled: boolean,
): boolean {
  if (item.requiresSessionRefresh && !sessionRefreshEnabled) return false;
  if (item.reporting) {
    return (
      permissions.includes("client.read") ||
      permissions.includes("project.read") ||
      permissions.includes("task.read") ||
      (permissions.includes("invoice.read") &&
        permissions.includes("payment.read"))
    );
  }
  if (item.requiredPermissions?.length)
    return item.requiredPermissions.every((permission) =>
      permissions.includes(permission),
    );
  return !item.permission || permissions.includes(item.permission);
}

export function getInternalNavigation(
  permissions: readonly string[],
  sessionRefreshEnabled = false,
): InternalNavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        canShowInternalNav(item, permissions, sessionRefreshEnabled),
      ),
    }))
    .filter((group) => group.items.length > 0);
}

function cleanPath(pathname: string) {
  return pathname.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
}

export function isInternalNavPath(pathname: string, href: string): boolean {
  const path = cleanPath(pathname);
  return path === href || (href !== "/internal" && path.startsWith(href + "/"));
}

export function getActiveInternalNav(
  pathname: string,
  nav: readonly InternalNavGroup[],
): InternalNavItem | undefined {
  return nav
    .flatMap((group) => group.items)
    .filter((item) => isInternalNavPath(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

export interface InternalBreadcrumb {
  title: string;
  href?: string;
}

function detailLabel(path: string): string {
  // Use static route vocabulary, never display UUIDs or user data obtained from the URL.
  const exact: Record<string, string> = {
    "/internal/tasks/recurring": "Recurring Tasks",
    "/internal/quotations/new": "Tambah Quotation",
    "/internal/quotations/identity": "Quotation Identity",
    "/internal/user-guide/quotation": "Quotation & Tanda Tangan",
    "/internal/user-guide/crm-leads": "CRM & Leads",
    "/internal/user-guide/clients-contracts": "Clients & Contracts",
    "/internal/user-guide/master-data-workflow": "Master Data & Workflow",
    "/internal/user-guide/projects": "Projects & Project Services",
    "/internal/user-guide/task-management": "Task Management",
    "/internal/user-guide/task-management-advanced": "Task Management Lanjutan",
    "/internal/user-guide/documents-knowledge-base":
      "Documents & Knowledge Base",
    "/internal/user-guide/finance-billing": "Finance & Billing",
    "/internal/user-guide/recurring-billing-profitability":
      "Recurring Billing & Profitability",
    "/internal/user-guide/reports-analytics": "Reports & Analytics",
    "/internal/user-guide/administration":
      "Administration — Users, Teams & Roles",
    "/internal/user-guide/support-security": "Support, Security & Sessions",
    "/internal/finance/invoices/new": "Tambah Invoice",
    "/internal/finance/payments/new": "Tambah Pembayaran",
    "/internal/finance/recurring-billing/new": "Tambah Recurring Billing",
    "/internal/finance/recurring-billing/jobs": "Billing Jobs",
    "/internal/contract-renewals": "Contract Renewals",
    "/internal/deliverables": "Deliverables",
    "/internal/email-notifications": "Email Notifications",
    "/internal/performance": "Performance",
    "/internal/performance/data": "Performance Data",
  };
  if (Object.hasOwn(exact, path)) return exact[path];
  const patterns: [RegExp, string][] = [
    [/^\/internal\/projects\/[^/]+$/, "Detail Project"],
    [/^\/internal\/clients\/[^/]+$/, "Detail Client"],
    [/^\/internal\/crm\/[^/]+$/, "Detail Lead"],
    [/^\/internal\/quotations\/[^/]+$/, "Detail Quotation"],
    [/^\/internal\/teams\/[^/]+$/, "Detail Team"],
    [/^\/internal\/roles\/[^/]+$/, "Detail Role"],
    [/^\/internal\/finance\/invoices\/[^/]+\/edit$/, "Edit Invoice"],
    [/^\/internal\/finance\/invoices\/[^/]+$/, "Detail Invoice"],
    [/^\/internal\/finance\/payments\/[^/]+\/edit$/, "Edit Pembayaran"],
    [/^\/internal\/finance\/payments\/[^/]+$/, "Detail Pembayaran"],
    [
      /^\/internal\/finance\/recurring-billing\/[^/]+\/edit$/,
      "Edit Recurring Billing",
    ],
    [
      /^\/internal\/finance\/recurring-billing\/[^/]+$/,
      "Detail Recurring Billing",
    ],
    [/^\/internal\/finance\/profitability\/[^/]+\/allocations$/, "Allocations"],
    [/^\/internal\/finance\/profitability\/[^/]+\/budgets$/, "Budgets"],
    [/^\/internal\/finance\/profitability\/[^/]+\/costs$/, "Costs"],
    [/^\/internal\/finance\/profitability\/[^/]+$/, "Detail Profitability"],
  ];
  return patterns.find(([pattern]) => pattern.test(path))?.[1] ?? "Detail";
}

export function getInternalBreadcrumbs(
  pathname: string,
  nav: readonly InternalNavGroup[],
): InternalBreadcrumb[] {
  const path = cleanPath(pathname);
  if (path === "/internal") return [{ title: "Overview" }];
  const result: InternalBreadcrumb[] = [
    { title: "Overview", href: "/internal" },
  ];
  const candidates = nav
    .flatMap((group) => group.items)
    .filter(
      (item) => item.href !== "/internal" && isInternalNavPath(path, item.href),
    )
    .sort((a, b) => a.href.length - b.href.length);
  for (const item of candidates) {
    result.push(
      path === item.href
        ? { title: item.title }
        : { title: item.title, href: item.href },
    );
  }
  if (!candidates.some((item) => item.href === path)) {
    result.push({ title: detailLabel(path) });
  }
  return result;
}
