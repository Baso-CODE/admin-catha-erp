// Pure calculations: never infer capacity, missing estimates, or hidden resources.
export type PerformanceRange = { dateFrom: string; dateTo: string };
export function inclusiveDays(from: string, to: string): number | null {
  const parse = (v: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return NaN;
    const d = new Date(`${v}T00:00:00Z`);
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v ? d.getTime() : NaN;
  };
  const n = (parse(to) - parse(from)) / 86400000 + 1;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
export function performanceAvailability(filters: PerformanceRange & {clientId: string; projectId: string}, permissions: string[]) {
  const days = inclusiveDays(filters.dateFrom, filters.dateTo);
  const rangeOk = days !== null && days <= 31;
  const task = permissions.includes('task.read');
  return {
    project: permissions.includes('project.read') && !filters.projectId,
    workload: task && (!filters.clientId || !!filters.projectId) && rangeOk,
    assignees: task && (!filters.clientId || !!filters.projectId),
    actual: task && permissions.includes('task.manage') && !filters.clientId && !filters.projectId && rangeOk,
    rangeOk,
  };
}
export function ratio(numerator: number, denominator: number): number | null {
  return Number.isFinite(numerator) && Number.isFinite(denominator) && numerator >= 0 && denominator > 0
    ? Math.round(numerator / denominator * 1000) / 10 : null;
}
export function sum(values: readonly number[]) { return values.reduce((a, b) => a + b, 0); }
export type CapacityRow = { assigneeId: string | null; name: string; minutes: number[]; unknown: number[]; capacity: (number | null)[]; unallocated: number };
export function resourceMetrics(row: CapacityRow, fullCapacity: boolean) {
  const length = row.minutes.length;
  if (row.unknown.length !== length || row.capacity.length !== length || !length || [...row.minutes, ...row.unknown, row.unallocated].some(v => !Number.isFinite(v) || v < 0) || row.capacity.some(v => v !== null && (!Number.isFinite(v) || v < 0))) return null;
  const knownMinutes = sum(row.minutes), unknownTaskDays = sum(row.unknown);
  const capacityVisible = fullCapacity && row.assigneeId !== null;
  const capacityComplete = capacityVisible && row.capacity.every(v => v !== null);
  const capacityMinutes = capacityComplete ? sum(row.capacity.map(v => v ?? 0)) : null;
  const knownOverDays = capacityVisible && row.capacity.some(v => v !== null) ? row.minutes.filter((n, i) => row.capacity[i] !== null && n > row.capacity[i]!).length : null;
  return { knownMinutes, unknownTaskDays, unallocatedMinutes: row.unallocated, capacityMinutes, knownOverDays,
    utilization: capacityMinutes !== null && unknownTaskDays === 0 ? ratio(knownMinutes, capacityMinutes) : null };
}
export function formatDuration(minutes: number | null) {
  if (minutes === null || !Number.isFinite(minutes) || minutes < 0) return '—';
  return `${Math.floor(minutes / 60).toLocaleString('id-ID')}j ${minutes % 60}m`;
}
