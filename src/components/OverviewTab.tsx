"use client";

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
  Legend,
} from "recharts";
import type {
  MstrDayData,
  ComparisonData,
  BtcTreasuryData,
  CapitalStructureData,
  StrcData,
} from "@/types";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatDateShort,
} from "@/lib/format";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{formatDateShort(label)}</p>
      {payload.map((entry: any, i: number) => (
        <p
          key={i}
          className="chart-tooltip-value"
          style={{ color: entry.color }}
        >
          {entry.name}:{" "}
          {typeof entry.value === "number"
            ? entry.value.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })
            : entry.value}
        </p>
      ))}
    </div>
  );
}

function ComparisonTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{formatDateShort(label)}</p>
      {payload.map((entry: any, i: number) => (
        <p
          key={i}
          className="chart-tooltip-value"
          style={{ color: entry.color }}
        >
          {entry.name}: {entry.value >= 0 ? "+" : ""}
          {entry.value.toFixed(1)}%
        </p>
      ))}
    </div>
  );
}

function ChartCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-4">
      <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
        {title}
      </h3>
      {children}
    </div>
  );
}

function MetricCard({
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

function Skeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="skeleton h-[280px]" />
        <div className="skeleton h-[280px]" />
        <div className="skeleton h-[260px]" />
        <div className="skeleton h-[260px]" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-20" />
        ))}
      </div>
    </div>
  );
}

const COMPARISON_COLORS: Record<string, string> = {
  MSTR: "#3B82F6",
  BTC: "#F59E0B",
  SPY: "#94A3B8",
};

const AXIS_PROPS = {
  axisLine: false as const,
  tickLine: false as const,
  tick: { fontSize: 11, fill: "#94A3B8" },
};

export default function OverviewTab() {
  const { data: mstrData, isLoading: mstrLoading } = useSWR<MstrDayData[]>(
    "/api/mstr?period=1Y",
    fetcher
  );
  const { data: comparisonData, isLoading: compLoading } =
    useSWR<ComparisonData>("/api/comparison?period=1Y", fetcher);
  const { data: btcData, isLoading: btcLoading } = useSWR<BtcTreasuryData>(
    "/api/btc-purchases",
    fetcher
  );
  const { data: capitalData, isLoading: capLoading } =
    useSWR<CapitalStructureData>(
      "/api/capital-structure?period=1Y",
      fetcher
    );
  const { data: strcData, isLoading: strcLoading } = useSWR<StrcData>(
    "/api/strc?period=1Y",
    fetcher
  );

  const isLoading =
    mstrLoading || compLoading || btcLoading || capLoading || strcLoading;
  if (isLoading) return <Skeleton />;
  if (!mstrData || !comparisonData || !btcData || !capitalData || !strcData)
    return <Skeleton />;

  // --- Derived data ---

  const mstrLatest = mstrData[mstrData.length - 1];

  // Comparison chart data
  const dateMap = new Map<string, Record<string, number | string>>();
  for (const s of comparisonData.series) {
    for (const d of s.data) {
      const existing = dateMap.get(d.date) || { date: d.date };
      existing[s.ticker] = d.normalizedReturn;
      dateMap.set(d.date, existing);
    }
  }
  const compChartData = Array.from(dateMap.values()).sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );
  const tickers = comparisonData.series.map((s) => s.ticker);

  // BTC cumulative holdings
  const holdingsData = btcData.purchases
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((p) => ({ date: p.date, btcHoldings: p.btcHoldings }));

  // Capital structure history
  const capHistory = capitalData.history;
  const capLatest = capHistory[capHistory.length - 1];

  // STRC latest
  const strcLatest = strcData.history[strcData.history.length - 1];

  // BTC stats
  const currentBtcPrice =
    btcData.btcPriceHistory.length > 0
      ? btcData.btcPriceHistory[btcData.btcPriceHistory.length - 1].close
      : 0;

  return (
    <div className="space-y-6">
      {/* Row 1: mNAV + Performance Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* mNAV Multiple — the core MSTR thesis metric */}
        <ChartCard title="mNAV Multiple — Premium to Bitcoin NAV">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={mstrData}>
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                {...AXIS_PROPS}
                minTickGap={40}
              />
              <YAxis
                {...AXIS_PROPS}
                tickFormatter={(v) => `${v.toFixed(1)}x`}
                domain={["auto", "auto"]}
              />
              <Tooltip content={<ChartTooltip />} />
              <ReferenceLine
                y={1}
                stroke="#94A3B8"
                strokeDasharray="4 4"
                strokeWidth={1}
                label={{
                  value: "Par",
                  position: "right",
                  fill: "#94A3B8",
                  fontSize: 11,
                }}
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
        </ChartCard>

        {/* Normalized Returns — how MSTR stacks up */}
        <ChartCard title="1Y Performance — MSTR vs BTC vs SPY">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={compChartData}>
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                {...AXIS_PROPS}
                minTickGap={40}
              />
              <YAxis
                {...AXIS_PROPS}
                tickFormatter={(v) =>
                  `${v >= 0 ? "+" : ""}${v.toFixed(0)}%`
                }
                domain={["auto", "auto"]}
              />
              <Tooltip content={<ComparisonTooltip />} />
              <ReferenceLine
                y={0}
                stroke="#94A3B8"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
              <Legend
                iconType="line"
                wrapperStyle={{ fontSize: 11, paddingTop: 4 }}
              />
              {tickers.map((ticker) => (
                <Line
                  key={ticker}
                  type="monotone"
                  dataKey={ticker}
                  name={ticker}
                  stroke={COMPARISON_COLORS[ticker] || "#94A3B8"}
                  strokeWidth={ticker === "MSTR" ? 2.5 : 1.5}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: COMPARISON_COLORS[ticker] || "#94A3B8",
                  }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 2: BTC Accumulation + Leverage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* BTC Accumulation — are they still buying? */}
        <ChartCard title="BTC Accumulation — Cumulative Holdings">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={holdingsData}>
              <defs>
                <linearGradient
                  id="ovHoldingsFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                {...AXIS_PROPS}
                minTickGap={40}
              />
              <YAxis
                {...AXIS_PROPS}
                tickFormatter={(v) => formatNumber(v, { compact: true })}
                domain={["auto", "auto"]}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="stepAfter"
                dataKey="btcHoldings"
                name="BTC Holdings"
                stroke="#F59E0B"
                strokeWidth={2}
                fill="url(#ovHoldingsFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Obligations vs BTC NAV — is leverage safe? */}
        <ChartCard title="Obligations vs BTC NAV — Leverage Health">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={capHistory}>
              <defs>
                <linearGradient
                  id="ovDebtFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#EF4444" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity={0} />
                </linearGradient>
                <linearGradient
                  id="ovPrefFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                {...AXIS_PROPS}
                minTickGap={40}
              />
              <YAxis
                {...AXIS_PROPS}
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
                fill="url(#ovDebtFill)"
                stackId="obligations"
              />
              <Area
                type="monotone"
                dataKey="pref"
                name="Preferred"
                stroke="#F59E0B"
                strokeWidth={1.5}
                fill="url(#ovPrefFill)"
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
        </ChartCard>
      </div>

      {/* Row 3: STRC charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="STRC Effective Yield">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={strcData.history}>
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                {...AXIS_PROPS}
                minTickGap={40}
              />
              <YAxis
                {...AXIS_PROPS}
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
        </ChartCard>

        <ChartCard title="STRC Price">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={strcData.history}>
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                {...AXIS_PROPS}
                minTickGap={40}
              />
              <YAxis
                {...AXIS_PROPS}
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
        </ChartCard>
      </div>

      {/* Thesis Health Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <MetricCard
          label="mNAV Multiple"
          value={mstrLatest ? `${mstrLatest.mnav.toFixed(2)}x` : "N/A"}
        />
        <MetricCard
          label="Total BTC"
          value={formatNumber(btcData.latestStats.btcHoldings)}
          sub={`NAV ${formatCurrency(btcData.latestStats.btcHoldings * currentBtcPrice, { compact: true })}`}
        />
        <MetricCard
          label="BTC Yield YTD"
          value={formatPercent(btcData.latestStats.btcYieldYtd, 1)}
          color={
            btcData.latestStats.btcYieldYtd >= 0
              ? "text-[#22C55E]"
              : "text-[#EF4444]"
          }
        />
        <MetricCard
          label="STRC Yield"
          value={strcLatest ? formatPercent(strcLatest.effectiveYield, 1) : "N/A"}
        />
        <MetricCard
          label="Leverage Ratio"
          value={capLatest ? formatPercent(capLatest.debtPrefByBtcNav, 1) : "N/A"}
          sub="Debt+Pref / BTC NAV"
        />
        <MetricCard
          label="MSTR 1Y Return"
          value={
            mstrLatest?.return1y != null
              ? formatPercent(mstrLatest.return1y, 1)
              : "N/A"
          }
          color={
            mstrLatest?.return1y != null
              ? mstrLatest.return1y >= 0
                ? "text-[#22C55E]"
                : "text-[#EF4444]"
              : undefined
          }
        />
      </div>
    </div>
  );
}
