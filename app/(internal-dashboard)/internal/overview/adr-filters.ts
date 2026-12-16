export const PRESETS = ["this-month", "last-month", "last-7", "last-30", "custom"] as const;
export type Preset = (typeof PRESETS)[number];
export type DashboardFilters = { preset: Preset; dateFrom: string; dateTo: string; clientId: string; projectId: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function jakartaToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
function iso(d: Date) { return d.toISOString().slice(0, 10); }
export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(d.getTime()) && iso(d) === value && value >= "1900-01-01" && value <= "2199-12-31";
}
export function validRange(from: string, to: string) {
  if (!validDate(from) || !validDate(to) || from > to) return false;
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  return (ty - fy) * 12 + tm - fm + 1 <= 24;
}
export function datesFor(preset: Exclude<Preset, "custom">, now = new Date()) {
  const today = jakartaToday(now);
  const [year, month, day] = today.split("-").map(Number);
  if (preset === "last-month") return { dateFrom: iso(new Date(Date.UTC(year, month - 2, 1))), dateTo: iso(new Date(Date.UTC(year, month - 1, 0))) };
  if (preset === "this-month") return { dateFrom: `${today.slice(0, 7)}-01`, dateTo: today };
  return { dateFrom: iso(new Date(Date.UTC(year, month - 1, day - (preset === "last-7" ? 6 : 29)))), dateTo: today };
}
export function parseDashboardFilters(params: Pick<URLSearchParams, "get">, now = new Date()): DashboardFilters {
  const p = params.get("period") ?? "";
  const preset = PRESETS.includes(p as Preset) ? p as Preset : "this-month";
  const from = params.get("dateFrom") ?? "";
  const to = params.get("dateTo") ?? "";
  const range = validRange(from, to);
  const actualPreset = preset === "custom" && !range ? "this-month" : preset;
  // Explicit dates make shared URLs reproducible; presets without dates use today's Jakarta calendar.
  const dates = range ? { dateFrom: from, dateTo: to } : datesFor(actualPreset === "custom" ? "this-month" : actualPreset, now);
  const clientId = params.get("clientId") ?? "";
  const projectId = params.get("projectId") ?? "";
  return { preset: actualPreset, ...dates, clientId: UUID.test(clientId) ? clientId : "", projectId: UUID.test(projectId) ? projectId : "" };
}
export function dashboardParams(filters: DashboardFilters, previous = "") {
  const params = new URLSearchParams(previous);
  params.set("period", filters.preset);
  params.set("dateFrom", filters.dateFrom);
  params.set("dateTo", filters.dateTo);
  for (const key of ["clientId", "projectId"] as const) {
    if (filters[key]) params.set(key, filters[key]); else params.delete(key);
  }
  return params;
}
export function scopedFilters(filters: DashboardFilters, permissions: string[]) {
  return { ...filters, clientId: permissions.includes("client.read") ? filters.clientId : "", projectId: permissions.includes("project.read") ? filters.projectId : "" };
}
export function reportQueries(filters: DashboardFilters) {
  const dates = { dateFrom: filters.dateFrom, dateTo: filters.dateTo };
  return {
    revenue: { ...dates, clientId: filters.clientId || undefined, projectId: filters.projectId || undefined },
    projects: { ...dates, clientId: filters.clientId || undefined, limit: 1 },
    workload: { projectId: filters.projectId || undefined },
  };
}
