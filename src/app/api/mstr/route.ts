import { NextResponse } from "next/server";
import { query } from "@/lib/db";

interface MstrRow {
  timestamp: string;
  close: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  market_cap: number;
  btc_nav: number;
  mnav: number;
  btc_price: number;
  btc_count: number;
  debt: number;
  pref: number;
  debt_pref_by_btc_nav: number;
  "30d_historic_volatility": number;
  enterprise_value: number;
  "3_month_return": number;
  "1_year_return": number;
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "1y";
    const startDate = getPeriodStartDate(period);

    let rows: MstrRow[];

    if (startDate) {
      rows = await query<MstrRow>(
        `SELECT timestamp, close, open, high, low, volume, market_cap, btc_nav, mnav,
                btc_price, btc_count, debt, pref, debt_pref_by_btc_nav,
                "30d_historic_volatility", enterprise_value, "3_month_return", "1_year_return"
         FROM investor_analytics_price_history_1day_mstr
         WHERE timestamp >= $1
         ORDER BY timestamp ASC`,
        [formatDate(startDate)]
      );
    } else {
      rows = await query<MstrRow>(
        `SELECT timestamp, close, open, high, low, volume, market_cap, btc_nav, mnav,
                btc_price, btc_count, debt, pref, debt_pref_by_btc_nav,
                "30d_historic_volatility", enterprise_value, "3_month_return", "1_year_return"
         FROM investor_analytics_price_history_1day_mstr
         ORDER BY timestamp ASC`
      );
    }

    const data = rows.map((row) => ({
      date: formatDate(new Date(row.timestamp)),
      close: Number(row.close),
      open: Number(row.open),
      high: Number(row.high),
      low: Number(row.low),
      volume: Number(row.volume),
      marketCap: Number(row.market_cap),
      btcNav: Number(row.btc_nav),
      mnav: Number(row.mnav),
      btcPrice: Number(row.btc_price),
      btcCount: Number(row.btc_count),
      debt: Number(row.debt),
      pref: Number(row.pref),
      debtPrefByBtcNav: Number(row.debt_pref_by_btc_nav),
      volatility30d: Number(row["30d_historic_volatility"]),
      enterpriseValue: Number(row.enterprise_value),
      return3m: Number(row["3_month_return"]),
      return1y: Number(row["1_year_return"]),
    }));

    return NextResponse.json(data);
  } catch (error) {
    console.error("MSTR API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
