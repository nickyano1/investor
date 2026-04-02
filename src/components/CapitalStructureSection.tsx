"use client";

import { useState } from "react";
import useSWR from "swr";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import type { CapitalStructureData } from "@/types";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatDate,
  formatDateShort,
} from "@/lib/format";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const PERIODS = ["3M", "6M", "1Y", "ALL"] as const;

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

function PeriodSelector({
  selected,
  onChange,
}: {
  selected: string;
  onChange: (p: string) => void;
}) {
  return (
    <div className="flex gap-1 bg-slate-100 dark:bg-[#1a1a2a] rounded-lg p-1">
      {PERIODS.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
            selected === p
              ? "bg-white dark:bg-[#2a2a3e] text-slate-900 dark:text-white shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
          }`}
        >
          {p}
        </button>
      ))}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-[280px] w-full" />
      <div className="skeleton h-[280px] w-full" />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-20" />
        ))}
      </div>
      <div className="skeleton h-[300px] w-full" />
    </div>
  );
}

function KpiCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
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
    </div>
  );
}

export default function CapitalStructureSection() {
  const [period, setPeriod] = useState("1Y");
  const { data, isLoading } = useSWR<CapitalStructureData>(
    `/api/capital-structure?period=${period}`,
    fetcher
  );
  const { data: overviewData } = useSWR<{ mstr: { price: number } }>(
    "/api/overview",
    fetcher
  );

  if (isLoading || !data) return <Skeleton />;

  const { history, debt, latestStats } = data;
  const mstrPrice = overviewData?.mstr?.price ?? 0;

  // Latest ratio
  const latestHistory = history[history.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Leverage Ratio (Debt+Pref / BTC NAV)
        </h3>
        <PeriodSelector selected={period} onChange={setPeriod} />
      </div>

      {/* Leverage Ratio Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={history}>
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
              tickFormatter={(v) => formatPercent(v, 0)}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <Line
              type="monotone"
              dataKey="debtPrefByBtcNav"
              name="Debt+Pref / BTC NAV"
              stroke="#EF4444"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#EF4444" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Stacked: Debt + Pref vs BTC NAV */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          Obligations vs BTC NAV
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={history}>
            <defs>
              <linearGradient id="debtFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EF4444" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#EF4444" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="prefFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.15} />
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
              dataKey="debt"
              name="Debt"
              stroke="#EF4444"
              strokeWidth={1.5}
              fill="url(#debtFill)"
              stackId="obligations"
            />
            <Area
              type="monotone"
              dataKey="pref"
              name="Preferred"
              stroke="#F59E0B"
              strokeWidth={1.5}
              fill="url(#prefFill)"
              stackId="obligations"
            />
            <Line
              type="monotone"
              dataKey="btcNav"
              name="BTC NAV"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard
          label="Total Debt"
          value={formatCurrency(latestStats.debt, { compact: true })}
        />
        <KpiCard
          label="Preferred Equity"
          value={formatCurrency(latestStats.pref, { compact: true })}
        />
        <KpiCard
          label="Operating Cash"
          value={formatCurrency(latestStats.cash, { compact: true })}
        />
        <KpiCard
          label="Avg Debt Maturity"
          value={`${latestStats.debtYears.toFixed(1)} yrs`}
        />
        <KpiCard
          label="Debt+Pref / BTC NAV"
          value={
            latestHistory
              ? formatPercent(latestHistory.debtPrefByBtcNav, 1)
              : "N/A"
          }
        />
      </div>

      {/* Convertible Debt Table */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-[#1E1E2E]">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Convertible Debt Instruments
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-[#0f0f1a]">
              <tr className="text-left text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Maturity</th>
                <th className="px-4 py-3 font-medium text-right">Coupon</th>
                <th className="px-4 py-3 font-medium text-right">Notional</th>
                <th className="px-4 py-3 font-medium text-right">
                  Conv. Price
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  In/Out of Money
                </th>
              </tr>
            </thead>
            <tbody>
              {debt.map((d, i) => {
                const distance =
                  mstrPrice > 0
                    ? ((d.conversionPrice - mstrPrice) / mstrPrice) * 100
                    : 0;
                const isInMoney = mstrPrice >= d.conversionPrice;

                return (
                  <tr
                    key={d.name + i}
                    className={`border-t border-slate-100 dark:border-[#1a1a2a] ${
                      i % 2 === 0
                        ? "bg-white dark:bg-[#12121A]"
                        : "bg-slate-50/50 dark:bg-[#0f0f18]"
                    }`}
                  >
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-200">
                      {d.name}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-600 dark:text-slate-400">
                      {formatDate(d.maturity)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatPercent(d.coupon, 3)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatCurrency(d.notional, { compact: true })}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatCurrency(d.conversionPrice)}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right tabular-nums font-medium ${
                        isInMoney ? "text-[#22C55E]" : "text-[#EF4444]"
                      }`}
                    >
                      {isInMoney
                        ? `In (up ${Math.abs(distance).toFixed(0)}%)`
                        : `Out (needs +${Math.abs(distance).toFixed(0)}%)`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
