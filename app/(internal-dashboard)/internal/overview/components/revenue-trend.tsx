"use client";

import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { revenueReportService } from "@/app/services/revenue-report.service";
import type { RevenueReportQuery, RevenueTrend } from "@/app/types/revenue-report.type";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface RevenueTrendChartProps { refreshKey: number; query?: RevenueReportQuery }
function formatMoney(value: number | string, currency: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || (typeof value === "string" && !value.trim())) return "—";
  try { return new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 2 }).format(n); }
  catch { return `${currency} ${value}`; }
}
function formatMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
}
function numberOrNull(value: string) { return value.trim() && Number.isFinite(Number(value)) ? Number(value) : null; }
export function RevenueTrendChart({ refreshKey, query = {} }: RevenueTrendChartProps) {
  const queryKey = JSON.stringify(query);
  const key = `${refreshKey}:${queryKey}`;
  const [result, setResult] = useState<{ key: string; data: RevenueTrend | null; error: boolean } | null>(null);
  const [currency, setCurrency] = useState("");
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => revenueReportService.getTrend(JSON.parse(queryKey) as RevenueReportQuery)).then(response => {
      if (active) setResult({ key, data: response.data, error: false });
    }).catch(() => { if (active) setResult({ key, data: null, error: true }); });
    return () => { active = false; };
  }, [key, queryKey]);
  const current = result?.key === key ? result : null;
  const data = current?.data;
  const selected = data?.seriesByCurrency.find(item => item.currency === currency) ?? data?.seriesByCurrency.find(item => item.currency === "IDR") ?? data?.seriesByCurrency[0];
  const chartData = selected?.points.map(point => ({ month: formatMonth(point.month), netRevenue: numberOrNull(point.netRevenue), cashCollected: numberOrNull(point.cashCollected) })) ?? [];
  return <Card className="min-w-0 shadow-none"><CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="space-y-1"><CardTitle>Revenue Trend</CardTitle><CardDescription>Net Revenue dan Cash Collected per bulan kalender UTC, dalam periode dan cakupan laporan yang dipilih. Mata uang dipisahkan.</CardDescription></div>{data && selected && <Select value={selected.currency} onValueChange={setCurrency}><SelectTrigger aria-label="Mata uang revenue trend" className="w-full sm:w-28"><SelectValue /></SelectTrigger><SelectContent>{data.seriesByCurrency.map(item => <SelectItem key={item.currency} value={item.currency}>{item.currency}</SelectItem>)}</SelectContent></Select>}</CardHeader><CardContent aria-busy={!current}>{!current ? <div role="status" aria-label="Memuat revenue trend" className="h-64 animate-pulse rounded-lg bg-muted" /> : current.error ? <p role="alert" className="py-8 text-sm text-destructive">Gagal memuat Revenue Trend. Gunakan Refresh.</p> : !selected || !selected.points.length ? <p className="py-8 text-sm text-muted-foreground">Belum ada transaksi pada periode ini.</p> : <div className="space-y-5"><div className="grid gap-3 sm:grid-cols-2"><div><p className="text-xs text-muted-foreground">Net Revenue</p><p className="break-words text-xl font-semibold tabular-nums">{formatMoney(selected.totals.netRevenue, selected.currency)}</p></div><div><p className="text-xs text-muted-foreground">Cash Collected</p><p className="break-words text-xl font-semibold tabular-nums">{formatMoney(selected.totals.cashCollected, selected.currency)}</p></div></div><div className="h-64 w-full min-w-0 sm:h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} accessibilityLayer margin={{ top: 10, right: 12, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" /><XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} tick={{ fill: "hsl(var(--muted-foreground))" }} /><YAxis tickLine={false} axisLine={false} width={65} fontSize={11} tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={value => new Intl.NumberFormat("id-ID", { notation: "compact" }).format(value)} /><Tooltip formatter={value => value == null ? "—" : formatMoney(Number(value), selected.currency)} contentStyle={{ borderRadius: 8, background: "hsl(var(--card))", color: "hsl(var(--card-foreground))", borderColor: "hsl(var(--border))" }} /><Legend /><Line type="linear" dataKey="netRevenue" name="Net Revenue" stroke="hsl(var(--brand-ink))" strokeWidth={2.5} dot={{ r: 3 }} /><Line type="linear" dataKey="cashCollected" name="Cash Collected" stroke="hsl(var(--status-success-foreground))" strokeDasharray="5 3" strokeWidth={2.5} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div><details className="text-xs"><summary className="cursor-pointer text-muted-foreground">Lihat data grafik dalam tabel</summary><div className="mt-3 overflow-x-auto"><table className="w-full text-left"><thead><tr className="border-b"><th className="p-2">Bulan</th><th className="p-2">Net Revenue</th><th className="p-2">Cash Collected</th></tr></thead><tbody>{selected.points.map(point => <tr key={point.month} className="border-b"><td className="p-2">{formatMonth(point.month)}</td><td className="p-2">{formatMoney(point.netRevenue, selected.currency)}</td><td className="p-2">{formatMoney(point.cashCollected, selected.currency)}</td></tr>)}</tbody></table></div></details></div>}</CardContent></Card>;
}
