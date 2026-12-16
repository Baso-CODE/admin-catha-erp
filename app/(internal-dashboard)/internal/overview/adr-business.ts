import { validRange } from './adr-filters';
import type { DashboardFilters } from './adr-filters';
export function businessAvailability(filters: DashboardFilters, permissions: readonly string[]) {
  const has = (p: string) => permissions.includes(p);
  const revenue = has('invoice.read') && has('payment.read');
  const profit = has('project.read') && has('profitability.read');
  const client = has('client.read');
  return { revenue, profit, client, clientFinance: client && revenue, cohort: !filters.projectId };
}
export function previousPeriod(from: string, to: string) {
  if (!validRange(from, to)) return null;
  const start = Date.parse(from + 'T00:00:00Z'), end = Date.parse(to + 'T00:00:00Z');
  const days = Math.round((end - start) / 86400000) + 1;
  const dateFrom = new Date(start - days * 86400000).toISOString().slice(0, 10);
  const dateTo = new Date(start - 86400000).toISOString().slice(0, 10);
  return validRange(dateFrom, dateTo) ? { dateFrom, dateTo } : null;
}
export function safeDecimal(value: string | null | undefined) {
  if (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER / 100 ? n : null;
}
export function changePercent(current: string | null | undefined, previous: string | null | undefined) {
  const c = safeDecimal(current), p = safeDecimal(previous);
  return c === null || p === null || p <= 0 ? null : ((c - p) / p) * 100;
}
export function money(value: string | null | undefined, currency: string | null | undefined) {
  if (!currency || typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value)) return '—';
  const n = safeDecimal(value);
  if (n === null) return `${currency} ${value}`;
  try { return new Intl.NumberFormat('id-ID', {style:'currency', currency, minimumFractionDigits:0, maximumFractionDigits:2}).format(n); }
  catch { return `${currency} ${value}`; }
}
export function percent(value: number | null | undefined) {
  return value == null || !Number.isFinite(value) ? '—' : `${value.toLocaleString('id-ID', {maximumFractionDigits: 1})}%`;
}
export function reportLink(path: string, params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k,v]) => { if(v) query.set(k,v); });
  return query.size ? `${path}?${query.toString()}` : path;
}
