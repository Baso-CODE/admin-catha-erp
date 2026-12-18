export type OverviewTone = "neutral" | "warning" | "danger";

export function dashboardPresentation(permissions: readonly string[]) {
  const canClient = permissions.includes("client.read");
  const canProject = permissions.includes("project.read");
  const canTask = permissions.includes("task.read");
  const canRevenue = permissions.includes("invoice.read") && permissions.includes("payment.read");
  const hasSnapshot = canClient || canProject || canTask;
  const hasPriorities = canProject || canTask;
  const hasReports = hasSnapshot || canRevenue;
  const sectionLinks = [
    ...(hasSnapshot ? [{ id: "overview-snapshot", label: "Snapshot" }] : []),
    ...(hasPriorities ? [{ id: "overview-priorities", label: "Prioritas kerja" }] : []),
    ...(hasReports ? [{ id: "overview-reports", label: "Laporan" }, { id: "overview-export", label: "Ekspor" }] : []),
  ];
  return { canClient, canProject, canTask, canRevenue, hasSnapshot, hasPriorities, hasReports, sectionLinks };
}

export function overviewAttentionTone(value: number | null | undefined, tone: Exclude<OverviewTone, "neutral">): OverviewTone {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? tone : "neutral";
}

export function formatOverviewCount(value: string | number | null): string {
  if (value === null) return "—";
  if (typeof value === "number") return Number.isFinite(value) ? new Intl.NumberFormat("id-ID").format(value) : "—";
  return value;
}
