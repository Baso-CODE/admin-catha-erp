"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { revenueReportService } from "@/app/services/revenue-report.service";
import type { RevenueTrend } from "@/app/types/revenue-report.type";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RevenueTrendChartProps {
  refreshKey: number;
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMonth(value: string) {
  const [year, month] = value.split("-").map(Number);

  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function RevenueTrendChart({ refreshKey }: RevenueTrendChartProps) {
  const [data, setData] = useState<RevenueTrend | null>(null);

  const [currency, setCurrency] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadTrend() {
      setLoading(true);
      setData(null);

      try {
        const response = await revenueReportService.getTrend();

        if (cancelled) return;

        setData(response.data);

        setCurrency((current) => {
          const currencies = response.data.seriesByCurrency.map(
            (item) => item.currency,
          );

          if (currencies.includes(current)) {
            return current;
          }

          return currencies.includes("IDR") ? "IDR" : (currencies[0] ?? "");
        });
      } catch (error) {
        if (cancelled) return;

        console.error("Gagal memuat revenue trend:", error);

        setData(null);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadTrend();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const selectedSeries = data?.seriesByCurrency.find(
    (item) => item.currency === currency,
  );

  const chartData =
    selectedSeries?.points.map((point) => ({
      month: formatMonth(point.month),
      netRevenue: Number(point.netRevenue),
      cashCollected: Number(point.cashCollected),
    })) ?? [];

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle>Revenue Trend</CardTitle>

          <CardDescription>
            Net Revenue dan Cash Collected selama 12 bulan kalender, termasuk
            bulan berjalan.
          </CardDescription>
        </div>

        {data && data.seriesByCurrency.length > 0 && (
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger
              aria-label="Mata uang revenue trend"
              className="w-full sm:w-28">
              <SelectValue placeholder="Currency" />
            </SelectTrigger>

            <SelectContent>
              {data.seriesByCurrency.map((item) => (
                <SelectItem key={item.currency} value={item.currency}>
                  {item.currency}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="h-72 animate-pulse rounded-lg bg-muted" />
        ) : !data ? (
          <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
            Gagal memuat Revenue Trend.
          </div>
        ) : !selectedSeries ? (
          <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
            Belum ada transaksi pada periode ini.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Net Revenue</p>

                <p className="mt-1 break-words text-xl font-semibold">
                  {formatMoney(
                    Number(selectedSeries.totals.netRevenue),
                    currency,
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Cash Collected</p>

                <p className="mt-1 break-words text-xl font-semibold">
                  {formatMoney(
                    Number(selectedSeries.totals.cashCollected),
                    currency,
                  )}
                </p>
              </div>
            </div>

            <div className="h-80 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  accessibilityLayer
                  margin={{
                    top: 10,
                    right: 12,
                    left: 0,
                    bottom: 0,
                  }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="currentColor"
                    opacity={0.1}
                  />

                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                  />

                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    width={65}
                    tickFormatter={(value) =>
                      new Intl.NumberFormat("id-ID", {
                        notation: "compact",
                      }).format(value)
                    }
                  />

                  <Tooltip
                    formatter={(value) => formatMoney(Number(value), currency)}
                    contentStyle={{
                      borderRadius: 8,
                    }}
                  />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="netRevenue"
                    name="Net Revenue"
                    stroke="#eab308"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />

                  <Line
                    type="monotone"
                    dataKey="cashCollected"
                    name="Cash Collected"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <details className="text-xs">
              <summary className="cursor-pointer text-muted-foreground">
                Lihat data grafik dalam tabel
              </summary>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b">
                      <th className="p-2">Bulan</th>
                      <th className="p-2">Net Revenue</th>
                      <th className="p-2">Cash Collected</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSeries.points.map((point) => (
                      <tr key={point.month} className="border-b">
                        <td className="p-2">{formatMonth(point.month)}</td>
                        <td className="p-2">
                          {formatMoney(Number(point.netRevenue), currency)}
                        </td>
                        <td className="p-2">
                          {formatMoney(Number(point.cashCollected), currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
