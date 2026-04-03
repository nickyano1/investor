"use client";

import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

interface Alert {
  id: string;
  severity: "critical" | "warning" | "info";
  category: string;
  title: string;
  detail: string;
}

function AlertItem({ alert }: { alert: Alert }) {
  const s = alert.severity;

  const containerClass =
    s === "critical"
      ? "bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-500/30"
      : s === "warning"
        ? "bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30"
        : "bg-blue-50 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/20";

  const dotClass =
    s === "critical"
      ? "bg-red-500"
      : s === "warning"
        ? "bg-amber-500"
        : "bg-blue-400";

  const badgeClass =
    s === "critical"
      ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400"
      : s === "warning"
        ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
        : "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400";

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 rounded-lg border ${containerClass}`}
    >
      <div className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-0.5">
          <span
            className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${badgeClass}`}
          >
            {alert.category}
          </span>
          <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {alert.title}
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {alert.detail}
        </p>
      </div>
    </div>
  );
}

export default function AlertsBanner() {
  const { data, isLoading } = useSWR<{ alerts: Alert[] }>(
    "/api/alerts",
    fetcher,
    { refreshInterval: 60000 }
  );

  if (isLoading || !data?.alerts?.length) return null;

  const { alerts } = data;
  const hasCritical = alerts.some((a) => a.severity === "critical");

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Alerts
        </h2>
        <span className="text-xs tabular-nums text-slate-400 dark:text-slate-500">
          {alerts.length}
        </span>
        {hasCritical && (
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {alerts.map((alert) => (
          <AlertItem key={alert.id} alert={alert} />
        ))}
      </div>
    </div>
  );
}
