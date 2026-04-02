import { NextResponse } from "next/server";
import { query } from "@/lib/db";

interface MstrRow {
  timestamp: string;
  close: number;
  btc_price: number;
}

interface SpyRow {
  timestamp: string;
  close: number;
}

function getPeriodStartDate(period: string): Date | null {
  const now = new Date();
  switch (period) {
    case "3m":
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    case "6m":
      return new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    case "1y":
      return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    case "all":
      return null;
    default:
      return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  }
}

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function normalizeToReturn(data: { date: string; value: number }[]): { date: string; normalizedReturn: number }[] {
  if (data.length === 0) return [];
  const firstValue = data[0].value;
  if (firstValue === 0) return data.map((d) => ({ date: d.date, normalizedReturn: 0 }));
  return data.map((d) => ({
    date: d.date,
    normalizedReturn: (d.value / firstValue - 1) * 100,
  }));
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "1y";
    const startDate = getPeriodStartDate(period);

    // Get MSTR close and BTC price from the mstr table
    let mstrRows: MstrRow[];
    if (startDate) {
      mstrRows = await query<MstrRow>(
        `SELECT timestamp, close, btc_price
         FROM investor_analytics_price_history_1day_mstr
         WHERE timestamp >= $1
         ORDER BY timestamp ASC`,
        [formatDate(startDate)]
      );
    } else {
      mstrRows = await query<MstrRow>(
        `SELECT timestamp, close, btc_price
         FROM investor_analytics_price_history_1day_mstr
         ORDER BY timestamp ASC`
      );
    }

    // Try to get SPY from the generic price history table
    let spyRows: SpyRow[] = [];
    try {
      if (startDate) {
        spyRows = await query<SpyRow>(
          `SELECT timestamp, close
           FROM investor_analytics_price_history_1day
           WHERE ticker = 'SPY' AND timestamp >= $1
           ORDER BY timestamp ASC`,
          [formatDate(startDate)]
        );
      } else {
        spyRows = await query<SpyRow>(
          `SELECT timestamp, close
           FROM investor_analytics_price_history_1day
           WHERE ticker = 'SPY'
           ORDER BY timestamp ASC`
        );
      }
    } catch {
      // Table may not exist; SPY data will be empty
      spyRows = [];
    }

    const mstrData = mstrRows.map((row) => ({
      date: formatDate(new Date(row.timestamp)),
      value: Number(row.close),
    }));

    const btcData = mstrRows
      .filter((row) => row.btc_price != null)
      .map((row) => ({
        date: formatDate(new Date(row.timestamp)),
        value: Number(row.btc_price),
      }));

    const spyData = spyRows.map((row) => ({
      date: formatDate(new Date(row.timestamp)),
      value: Number(row.close),
    }));

    return NextResponse.json({
      series: [
        { ticker: "MSTR", data: normalizeToReturn(mstrData) },
        { ticker: "BTC", data: normalizeToReturn(btcData) },
        { ticker: "SPY", data: normalizeToReturn(spyData) },
      ],
    });
  } catch (error) {
    console.error("Comparison API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
