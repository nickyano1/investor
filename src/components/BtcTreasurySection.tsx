"use client";

import useSWR from "swr";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  AreaChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  Line,
} from "recharts";
import type { BtcTreasuryData, BtcPurchase } from "@/types";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatDate,
  formatDateShort,
} from "@/lib/format";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{formatDateShort(label)}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="chart-tooltip-value" style={{ color: entry.color }}>
          {entry.name}:{" "}
          {typeof entry.value === "number"
            ? entry.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
            : entry.value}
        </p>
      ))}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-20" />
        ))}
      </div>
      <div className="skeleton h-[300px] w-full" />
      <div className="skeleton h-[250px] w-full" />
      <div className="skeleton h-[300px] w-full" />
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
        {label}
      </p>
      <p
        className={`text-lg font-semibold tabular-nums ${
          color || "text-slate-900 dark:text-slate-100"
        }`}
      >
        {value}
      </p>
      {sub && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
          {sub}
        </p>
      )}
    </div>
  );
}

export default function BtcTreasurySection() {
  const { data, isLoading } = useSWR<BtcTreasuryData>(
    "/api/btc-purchases",
    fetcher
  );

  if (isLoading || !data) return <Skeleton />;

  const { purchases, latestStats, btcPriceHistory } = data;

  const currentBtcPrice =
    btcPriceHistory.length > 0
      ? btcPriceHistory[btcPriceHistory.length - 1].close
      : 0;

  const isAboveAvgCost = currentBtcPrice >= latestStats.avgCost;

  // Merge purchase data onto btcPriceHistory for the timeline chart
  const purchaseMap = new Map(
    purchases.map((p) => [p.date, p])
  );
  const timelineData = btcPriceHistory.map((d) => {
    const purchase = purchaseMap.get(d.date);
    return {
      date: d.date,
      btcPrice: d.close,
      purchasePrice: purchase ? purchase.purchasePrice : undefined,
      btcAcquired: purchase ? purchase.btcAcquired : undefined,
    };
  });

  // Cumulative holdings from purchases
  const holdingsData = purchases
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((p) => ({
      date: p.date,
      btcHoldings: p.btcHoldings,
    }));

  // Sorted purchases newest first for table
  const sortedPurchases = purchases
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard
          label="Total BTC"
          value={formatNumber(latestStats.btcHoldings)}
        />
        <KpiCard
          label="BTC NAV"
          value={formatCurrency(latestStats.btcHoldings * currentBtcPrice, {
            compact: true,
          })}
        />
        <KpiCard
          label="Avg Cost / Current"
          value={formatCurrency(latestStats.avgCost, { decimals: 0 })}
          sub={formatCurrency(currentBtcPrice, { decimals: 0 })}
          color={isAboveAvgCost ? "text-[#22C55E]" : "text-[#EF4444]"}
        />
        <KpiCard
          label="BTC Yield YTD"
          value={formatPercent(latestStats.btcYieldYtd, 1)}
          color={
            latestStats.btcYieldYtd >= 0
              ? "text-[#22C55E]"
              : "text-[#EF4444]"
          }
        />
        <KpiCard
          label="BTC Gain YTD"
          value={`${formatNumber(latestStats.btcGainYtd)} BTC`}
          color={
            latestStats.btcGainYtd >= 0
              ? "text-[#22C55E]"
              : "text-[#EF4444]"
          }
        />
      </div>

      {/* Purchase Timeline Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          Purchase Timeline
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={timelineData}>
            <defs>
              <linearGradient id="btcFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tickFormatter={formatDateShort}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              minTickGap={50}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              tickFormatter={(v) =>
                `$${formatNumber(v, { compact: true })}`
              }
              domain={["auto", "auto"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="btcPrice"
              name="BTC Price"
              stroke="#F59E0B"
              strokeWidth={2}
              fill="url(#btcFill)"
              dot={false}
            />
            <Scatter
              dataKey="purchasePrice"
              name="Purchase"
              fill="#3B82F6"
              r={5}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Cumulative Holdings Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          Cumulative BTC Holdings
        </h3>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={holdingsData}>
            <defs>
              <linearGradient id="holdingsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.2} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tickFormatter={formatDateShort}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              minTickGap={50}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              tickFormatter={(v) => formatNumber(v, { compact: true })}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="stepAfter"
              dataKey="btcHoldings"
              name="BTC Holdings"
              stroke="#10B981"
              strokeWidth={2}
              fill="url(#holdingsFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Purchase Log Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-[#1E1E2E]">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Purchase Log
          </h3>
        </div>
        <div className="max-h-[400px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 dark:bg-[#0f0f1a]">
              <tr className="text-left text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium text-right">BTC Acquired</th>
                <th className="px-4 py-3 font-medium text-right">Price/BTC</th>
                <th className="px-4 py-3 font-medium text-right">Avg Cost</th>
                <th className="px-4 py-3 font-medium text-right">Total Holdings</th>
              </tr>
            </thead>
            <tbody>
              {sortedPurchases.map((p, i) => (
                <tr
                  key={p.date + i}
                  className={`border-t border-slate-100 dark:border-[#1a1a2a] ${
                    i % 2 === 0
                      ? "bg-white dark:bg-[#12121A]"
                      : "bg-slate-50/50 dark:bg-[#0f0f18]"
                  }`}
                >
                  <td className="px-4 py-2.5 tabular-nums text-slate-600 dark:text-slate-400">
                    {formatDate(p.date)}
                  </td>
                  <td className="px-4 py-2.5 text-slate-900 dark:text-slate-200 max-w-[200px] truncate">
                    {p.title}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                    {formatNumber(p.btcAcquired)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatCurrency(p.purchasePrice, { decimals: 0 })}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatCurrency(p.avgCost, { decimals: 0 })}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">
                    {formatNumber(p.btcHoldings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
