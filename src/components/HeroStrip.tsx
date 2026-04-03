"use client";

import useSWR from "swr";
import type { OverviewData } from "@/types";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatDate,
} from "@/lib/format";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function Skeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-6"
        >
          <div className="skeleton h-4 w-16 mb-3" />
          <div className="skeleton h-10 w-36 mb-4" />
          <div className="space-y-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-3 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ChangeIndicator({ value }: { value: number }) {
  const isUp = value >= 0;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-sm font-medium tabular-nums ${
        isUp
          ? "bg-emerald-500/10 text-[#22C55E]"
          : "bg-red-500/10 text-[#EF4444]"
      }`}
    >
      {isUp ? "+" : ""}
      {formatPercent(value / 100, 2)}
    </span>
  );
}

export default function HeroStrip() {
  const { data, error, isLoading } = useSWR<OverviewData>(
    "/api/overview",
    fetcher,
    { refreshInterval: 60000 }
  );

  if (isLoading) return <Skeleton />;

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 p-6 text-center">
        <p className="text-red-600 dark:text-red-400 text-sm">
          Failed to load overview data. Make sure you&apos;re connected to VPN.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* MSTR Card */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-5 border-l-4 border-l-[#3B82F6]">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            MSTR
          </p>
          <ChangeIndicator value={data.mstr.changePercent} />
        </div>
        <div className="mb-3">
          <span className="text-3xl font-bold tabular-nums tracking-tight">
            {formatCurrency(data.mstr.price)}
          </span>
        </div>
        <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex justify-between">
            <span>mNAV</span>
            <span className="tabular-nums font-semibold text-[#3B82F6]">
              {data.mstr.mnav.toFixed(2)}x
            </span>
          </div>
          <div className="flex justify-between">
            <span>Market Cap</span>
            <span className="tabular-nums font-medium text-slate-900 dark:text-slate-200">
              {formatCurrency(data.mstr.marketCap, { compact: true })}
            </span>
          </div>
          <div className="flex justify-between">
            <span>BTC NAV</span>
            <span className="tabular-nums font-medium text-slate-900 dark:text-slate-200">
              {formatCurrency(data.mstr.btcNav, { compact: true })}
            </span>
          </div>
        </div>
      </div>

      {/* BTC Card */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-5 border-l-4 border-l-[#F59E0B]">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Bitcoin
          </p>
          <ChangeIndicator value={data.btc.changePercent} />
        </div>
        <div className="mb-3">
          <span className="text-3xl font-bold tabular-nums tracking-tight">
            {formatCurrency(data.btc.price, { decimals: 0 })}
          </span>
        </div>
        <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex justify-between">
            <span>Holdings</span>
            <span className="tabular-nums font-semibold text-[#F59E0B]">
              {formatNumber(data.btc.holdings)} BTC
            </span>
          </div>
          <div className="flex justify-between">
            <span>BTC NAV</span>
            <span className="tabular-nums font-medium text-slate-900 dark:text-slate-200">
              {formatCurrency(data.btc.nav, { compact: true })}
            </span>
          </div>
        </div>
      </div>

      {/* STRC Card */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E1E2E] bg-white dark:bg-[#12121A] p-5 border-l-4 border-l-[#10B981]">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            STRC
          </p>
          <ChangeIndicator value={data.strc.changePercent} />
        </div>
        <div className="mb-3">
          <span className="text-3xl font-bold tabular-nums tracking-tight">
            {formatCurrency(data.strc.price)}
          </span>
        </div>
        <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex justify-between">
            <span>Effective Yield</span>
            <span className="tabular-nums font-semibold text-[#10B981]">
              {formatPercent(data.strc.effectiveYield, 1)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Dividend</span>
            <span className="tabular-nums font-medium text-slate-900 dark:text-slate-200">
              {formatCurrency(data.strc.dividend)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Next Payout</span>
            <span className="tabular-nums font-medium text-slate-900 dark:text-slate-200">
              {formatDate(data.strc.nextPayoutDate)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
