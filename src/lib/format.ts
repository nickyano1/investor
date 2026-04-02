export function formatCurrency(
  value: number,
  opts?: { compact?: boolean; decimals?: number }
): string {
  const { compact = false, decimals } = opts ?? {};
  if (compact) {
    if (Math.abs(value) >= 1e12)
      return `$${(value / 1e12).toFixed(decimals ?? 2)}T`;
    if (Math.abs(value) >= 1e9)
      return `$${(value / 1e9).toFixed(decimals ?? 2)}B`;
    if (Math.abs(value) >= 1e6)
      return `$${(value / 1e6).toFixed(decimals ?? 1)}M`;
    if (Math.abs(value) >= 1e3)
      return `$${(value / 1e3).toFixed(decimals ?? 0)}K`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals ?? 2,
    maximumFractionDigits: decimals ?? 2,
  }).format(value);
}

export function formatNumber(
  value: number,
  opts?: { compact?: boolean; decimals?: number }
): string {
  const { compact = false, decimals } = opts ?? {};
  if (compact) {
    if (Math.abs(value) >= 1e9)
      return `${(value / 1e9).toFixed(decimals ?? 2)}B`;
    if (Math.abs(value) >= 1e6)
      return `${(value / 1e6).toFixed(decimals ?? 1)}M`;
    if (Math.abs(value) >= 1e3)
      return `${(value / 1e3).toFixed(decimals ?? 0)}K`;
  }
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals ?? 0,
    maximumFractionDigits: decimals ?? 0,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
