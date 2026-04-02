"use client";

import { useState } from "react";
import useSWR from "swr";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Legend,
} from "recharts";
import type { ComparisonData } from "@/types";
import { formatDateShort } from "@/lib/format";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const PERIODS = ["3M", "6M", "1Y", "ALL"] as const;

const COLORS: Record<string, string> = {
  MSTR: "#3B82F6",
  BTC: "#F59E0B",
  SPY: "#94A3B8",
};

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{formatDateShort(label)}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="chart-tooltip-value" style={{ color: entry.color }}>
          {entry.name}: {entry.value >= 0 ? "+" : ""}
          {entry.value.toFixed(1)}%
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
  return <div className="skeleton h-[350px] w-full" />;
}

export default function ComparisonSection() {
  const [period, setPeriod] = useState("1Y");
  const { data, isLoading } = useSWR<ComparisonData>(
    `/api/comparison?period=${period}`,
    fetcher
  );

  if (isLoading || !data) return <Skeleton />;

  // Merge all series into a single dataset keyed by date
  const dateMap = new Map<string, Record<string, number | string>>();

  for (const s of data.series) {
    for (const d of s.data) {
      const existing = dateMap.get(d.date) || { date: d.date };
      existing[s.ticker] = d.normalizedReturn;
      dateMap.set(d.date, existing);
    }
  }

  const chartData = Array.from(dateMap.values()).sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );

  const tickers = data.series.map((s) => s.ticker);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Normalized Returns
        </h3>
        <PeriodSelector selected={period} onChange={setPeriod} />
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={chartData}>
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
              tickFormatter={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(0)}%`}
              domain={["auto", "auto"]}
            />
            <Tooltip content={<ChartTooltip />} />
            <ReferenceLine
              y={0}
              stroke="#94A3B8"
              strokeDasharray="4 4"
              strokeWidth={1}
            />
            <Legend
              iconType="line"
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            />
            {tickers.map((ticker) => (
              <Line
                key={ticker}
                type="monotone"
                dataKey={ticker}
                name={ticker}
                stroke={COLORS[ticker] || "#94A3B8"}
                strokeWidth={ticker === "MSTR" ? 2 : 1.5}
                dot={false}
                activeDot={{ r: 4, fill: COLORS[ticker] || "#94A3B8" }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
