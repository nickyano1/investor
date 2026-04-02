"use client";

import { useState } from "react";
import useSWR from "swr";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Cell,
} from "recharts";
import type { StrcData, StrcDayData } from "@/types";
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
      <div className="skeleton h-[250px] w-full" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-20" />
        ))}
      </div>
      <div className="skeleton h-[200px] w-full" />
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

export default function StrcSection() {
  const [period, setPeriod] = useState("1Y");
  const { data, isLoading } = useSWR<StrcData>(
    `/api/strc?period=${period}`,
    fetcher
  );

  if (isLoading || !data) return <Skeleton />;

  const { history } = data;
  const latest = history[history.length - 1];

  // Build correlation data from latest
  const correlationData = latest
    ? [
        { name: "MSTR", value: latest.mstrCorrelation, color: "#3B82F6" },
        { name: "BTC", value: latest.btcCorrelation, color: "#F59E0B" },
        { name: "SPY", value: latest.spyCorrelation, color: "#94A3B8" },
        { name: "S&P Pref", value: latest.spprefCorrelation, color: "#64748B" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Effective Yield
        </h3>
        <PeriodSelector selected={period} onChange={setPeriod} />
      </div>

      {/* Yield Chart */}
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
              tickFormatter={(v) => formatPercent(v, 1)}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <Line
              type="monotone"
              dataKey="effectiveYield"
              name="Effective Yield"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#10B981" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Price Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          STRC Price
        </h3>
        <ResponsiveContainer width="100%" height={250}>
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
              tickFormatter={(v) => `$${v}`}
              domain={["dataMin - 2", "dataMax + 2"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <Line
              type="monotone"
              dataKey="close"
              name="STRC"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#10B981" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* KPI Grid */}
      {latest && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <KpiCard
            label="Effective Yield"
            value={formatPercent(latest.effectiveYield, 1)}
          />
          <KpiCard
            label="Dividend / Share"
            value={formatCurrency(latest.dividend)}
          />
          <KpiCard
            label="Next Payout"
            value={formatDate(latest.nextPayoutDate)}
          />
          <KpiCard
            label="Notional Outstanding"
            value={formatCurrency(latest.notional, { compact: true })}
          />
          <KpiCard
            label="Lifetime Return"
            value={formatPercent(latest.lifetimeReturn, 1)}
            color={
              latest.lifetimeReturn >= 0
                ? "text-[#22C55E]"
                : "text-[#EF4444]"
            }
          />
          <KpiCard
            label="30d Volatility"
            value={formatPercent(latest.volatility30d, 1)}
          />
        </div>
      )}

      {/* Correlation Bars */}
      {correlationData.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
            Correlations
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart
              data={correlationData}
              layout="vertical"
              margin={{ left: 60, right: 40, top: 5, bottom: 5 }}
            >
              <XAxis
                type="number"
                domain={[0, 1]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#94A3B8" }}
                tickFormatter={(v) => v.toFixed(1)}
              />
              <YAxis
                type="category"
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "#94A3B8" }}
                width={55}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="chart-tooltip">
                      <p className="chart-tooltip-value">
                        {d.name}: {d.value.toFixed(2)}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                {correlationData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
