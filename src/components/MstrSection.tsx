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
  ReferenceLine,
} from "recharts";
import type { MstrDayData } from "@/types";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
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
          {entry.name}: {typeof entry.value === "number" ? entry.value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : entry.value}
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
      <div className="skeleton h-[300px] w-full" />
      <div className="skeleton h-[250px] w-full" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-20" />
        ))}
      </div>
    </div>
  );
}

export default function MstrSection() {
  const [period, setPeriod] = useState("1Y");
  const { data, isLoading } = useSWR<MstrDayData[]>(
    `/api/mstr?period=${period}`,
    fetcher
  );

  if (isLoading || !data) return <Skeleton />;

  const latest = data[data.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          mNAV Multiple
        </h3>
        <PeriodSelector selected={period} onChange={setPeriod} />
      </div>

      {/* mNAV Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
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
              tickFormatter={(v) => `${v.toFixed(1)}x`}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <ReferenceLine
              y={1}
              stroke="#94A3B8"
              strokeDasharray="4 4"
              strokeWidth={1}
              label={{ value: "Par", position: "right", fill: "#94A3B8", fontSize: 11 }}
            />
            <Line
              type="monotone"
              dataKey="mnav"
              name="mNAV"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#3B82F6" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Price + BTC Overlay */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          MSTR Price vs BTC
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="mstrFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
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
              yAxisId="left"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              tickFormatter={(v) => `$${formatNumber(v, { compact: true })}`}
              domain={["auto", "auto"]}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              tickFormatter={(v) => `$${formatNumber(v, { compact: true })}`}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="close"
              name="MSTR"
              stroke="#3B82F6"
              strokeWidth={2}
              fill="url(#mstrFill)"
              activeDot={{ r: 4, fill: "#3B82F6" }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="btcPrice"
              name="BTC"
              stroke="#F59E0B"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 4, fill: "#F59E0B" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* KPI Row */}
      {latest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard
            label="Market Cap / BTC NAV"
            value={`${formatCurrency(latest.marketCap, { compact: true })} / ${formatCurrency(latest.btcNav, { compact: true })}`}
          />
          <KpiCard
            label="Enterprise Value"
            value={formatCurrency(latest.enterpriseValue, { compact: true })}
          />
          <KpiCard
            label="30d Volatility"
            value={formatPercent(latest.volatility30d, 1)}
          />
          <KpiCard
            label="1Y Return"
            value={
              latest.return1y != null
                ? formatPercent(latest.return1y, 1)
                : "N/A"
            }
            color={
              latest.return1y != null
                ? latest.return1y >= 0
                  ? "text-[#22C55E]"
                  : "text-[#EF4444]"
                : undefined
            }
          />
        </div>
      )}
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
