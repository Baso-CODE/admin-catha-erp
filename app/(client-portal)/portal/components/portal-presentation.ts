export const portalNavigation = [
  { title: "Dashboard", url: "/portal", group: "Workspace", icon: "dashboard" },
  { title: "My Projects", url: "/portal/projects", group: "Workspace", icon: "projects" },
  { title: "My Services", url: "/portal/services", group: "Workspace", icon: "services" },
  { title: "Approvals", url: "/portal/approvals", group: "Workspace", icon: "approvals" },
  { title: "Documents", url: "/portal/documents", group: "Workspace", icon: "documents" },
  { title: "Performance", url: "/portal/performance", group: "Reports & Billing", icon: "performance" },
  { title: "Invoice & Payment", url: "/portal/invoices", group: "Reports & Billing", icon: "invoices" },
  { title: "Notifications", url: "/portal/notifications", group: "Account & Support", icon: "notifications" },
  { title: "Support", url: "/portal/support", group: "Account & Support", icon: "support" },
  { title: "Profile", url: "/portal/profile", group: "Account & Support", icon: "profile" },
  { title: "Security & Sessions", url: "/portal/security", group: "Account & Support", icon: "security" },
] as const;

export function visiblePortalNavigation(securityEnabled: boolean) {
  return portalNavigation.filter(item => securityEnabled || item.icon !== "security");
}

export function portalPathActive(pathname: string, url: string) {
  return pathname === url || (url !== "/portal" && pathname.startsWith(url + "/"));
}

export function portalPageTitle(pathname: string) {
  return portalNavigation.find(item => portalPathActive(pathname, item.url))?.title ?? "Client Portal";
}

export function portalStatusTone(status: string) {
  switch (status) {
    case "COMPLETED": case "APPROVED": case "ACTIVE": case "PAID": case "RESOLVED": case "CLOSED":
      return "border-status-success-foreground/25 bg-status-success text-status-success-foreground";
    case "CANCELLED": case "REJECTED": case "OVERDUE": case "URGENT":
      return "border-status-danger-foreground/25 bg-status-danger text-status-danger-foreground";
    case "ON_HOLD": case "PAUSED": case "CLIENT_REVISION": case "REVISION_REQUIRED": case "PENDING_CLIENT_APPROVAL": case "WAITING_CLIENT": case "HIGH": case "UNPAID": case "PARTIAL": case "PARTIALLY_PAID":
      return "border-status-warning-foreground/25 bg-status-warning text-status-warning-foreground";
    case "IN_PROGRESS": case "INTERNAL_REVIEW": case "OPEN": case "PLANNING": case "PUBLISHED": case "READY_FOR_CLIENT":
      return "border-status-info-foreground/25 bg-status-info text-status-info-foreground";
    default:
      return "border-border bg-status-neutral text-status-neutral-foreground";
  }
}

type DashboardSummary = {
  approvals: { pending: number };
  invoices: { overdue: number; outstanding: number };
};

export function portalPriorityActions(summary: DashboardSummary) {
  return [
    { label: "Invoice lewat jatuh tempo", count: summary.invoices.overdue, url: "/portal/invoices", tone: "OVERDUE" },
    { label: "Approval menunggu respons", count: summary.approvals.pending, url: "/portal/approvals", tone: "PENDING_CLIENT_APPROVAL" },
    { label: "Invoice belum lunas", count: summary.invoices.outstanding, url: "/portal/invoices", tone: "UNPAID" },
  ].filter(item => item.count > 0);
}
