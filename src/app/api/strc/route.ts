import { NextResponse } from "next/server";
import { query } from "@/lib/db";

interface StrcRow {
  timestamp: string;
  close: number;
  effective_yield: number;
  "30d_historic_volatility": number;
  mstr_correlation: number;
  btc_correlation: number;
  spy_correlation: number;
  sppref_correlation: number;
  dividend: number;
  next_payout_date: string;
  notional: number;
  lifetime_return: number;
  "3_month_return": number;
  "1_year_return": number;
  market_cap: number;
  trading_volume: number;
}

interface BenchmarkRow {
  timestamp: string;
  ticker: string;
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "1y";
    const startDate = getPeriodStartDate(period);

    let strcRows: StrcRow[];

    if (startDate) {
      const startStr = formatDate(startDate);
      strcRows = await query<StrcRow>(
        `SELECT timestamp, close, effective_yield, "30d_historic_volatility",
                mstr_correlation, btc_correlation, spy_correlation, sppref_correlation,
                dividend, next_payout_date, notional, lifetime_return,
                "3_month_return", "1_year_return", market_cap, trading_volume
         FROM investor_analytics_price_history_1day_strc
         WHERE timestamp >= $1
         ORDER BY timestamp ASC`,
        [startStr]
      );
    } else {
      strcRows = await query<StrcRow>(
        `SELECT timestamp, close, effective_yield, "30d_historic_volatility",
                mstr_correlation, btc_correlation, spy_correlation, sppref_correlation,
                dividend, next_payout_date, notional, lifetime_return,
                "3_month_return", "1_year_return", market_cap, trading_volume
         FROM investor_analytics_price_history_1day_strc
         ORDER BY timestamp ASC`
      );
    }

    // Try to fetch HYG and PFF benchmarks from the generic price history table
    let benchmarkRows: BenchmarkRow[] = [];
    try {
      if (startDate) {
        benchmarkRows = await query<BenchmarkRow>(
          `SELECT timestamp, ticker, close
           FROM investor_analytics_price_history_1day
           WHERE ticker IN ('HYG', 'PFF') AND timestamp >= $1
           ORDER BY timestamp ASC`,
          [formatDate(startDate)]
        );
      } else {
        benchmarkRows = await query<BenchmarkRow>(
          `SELECT timestamp, ticker, close
           FROM investor_analytics_price_history_1day
           WHERE ticker IN ('HYG', 'PFF')
           ORDER BY timestamp ASC`
        );
      }
    } catch {
      // Table may not exist; benchmarks will be empty
      benchmarkRows = [];
    }

    const hygData: { date: string; close: number }[] = [];
    const pffData: { date: string; close: number }[] = [];

    for (const row of benchmarkRows) {
      const entry = { date: formatDate(new Date(row.timestamp)), close: Number(row.close) };
      if (row.ticker === "HYG") hygData.push(entry);
      else if (row.ticker === "PFF") pffData.push(entry);
    }

    const history = strcRows.map((row) => ({
      date: formatDate(new Date(row.timestamp)),
      close: Number(row.close),
      effectiveYield: Number(row.effective_yield),
      volatility30d: Number(row["30d_historic_volatility"]),
      mstrCorrelation: Number(row.mstr_correlation),
      btcCorrelation: Number(row.btc_correlation),
      spyCorrelation: Number(row.spy_correlation),
      spprefCorrelation: Number(row.sppref_correlation),
      dividend: Number(row.dividend),
      nextPayoutDate: row.next_payout_date,
      notional: Number(row.notional),
      lifetimeReturn: Number(row.lifetime_return),
      return3m: Number(row["3_month_return"]),
      return1y: Number(row["1_year_return"]),
      marketCap: Number(row.market_cap),
      tradingVolume: Number(row.trading_volume),
    }));

    return NextResponse.json({
      history,
      benchmarks: {
        hyg: hygData,
        pff: pffData,
      },
    });
  } catch (error) {
    console.error("STRC API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
