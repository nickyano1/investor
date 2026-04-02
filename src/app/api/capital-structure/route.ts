import { NextResponse } from "next/server";
import { query } from "@/lib/db";

interface MstrHistoryRow {
  timestamp: string;
  debt: number;
  pref: number;
  btc_nav: number;
  market_cap: number;
  debt_pref_by_btc_nav: number;
}

interface DebtRow {
  name: string;
  issue_date: string;
  maturity: string;
  coupon: number;
  notional: number;
  market_value: number;
  price: number;
  conversion_price: number;
  yield: number;
  bitcoin_par: number;
  put_date: string;
}

interface StatsRow {
  cash: number;
  operating_cash: number;
  debt: number;
  pref: number;
  btc_holdings: number;
  basic_shares_outstanding: number;
  debt_years: number;
}

interface StatsHistoryCashRow {
  as_of_date: string;
  operating_cash: number;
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

    // Query MSTR price history for debt/pref/btcNav/marketCap
    let mstrRows: MstrHistoryRow[];
    if (startDate) {
      mstrRows = await query<MstrHistoryRow>(
        `SELECT timestamp, debt, pref, btc_nav, market_cap, debt_pref_by_btc_nav
         FROM investor_analytics_price_history_1day_mstr
         WHERE timestamp >= $1
         ORDER BY timestamp ASC`,
        [formatDate(startDate)]
      );
    } else {
      mstrRows = await query<MstrHistoryRow>(
        `SELECT timestamp, debt, pref, btc_nav, market_cap, debt_pref_by_btc_nav
         FROM investor_analytics_price_history_1day_mstr
         ORDER BY timestamp ASC`
      );
    }

    // Query cash from stats history to join with mstr history
    let cashRows: StatsHistoryCashRow[];
    if (startDate) {
      cashRows = await query<StatsHistoryCashRow>(
        `SELECT as_of_date, operating_cash
         FROM investor_analytics_mstr_stats_history
         WHERE as_of_date >= $1
         ORDER BY as_of_date ASC`,
        [formatDate(startDate)]
      );
    } else {
      cashRows = await query<StatsHistoryCashRow>(
        `SELECT as_of_date, operating_cash
         FROM investor_analytics_mstr_stats_history
         ORDER BY as_of_date ASC`
      );
    }

    // Build a map of date -> cash for joining
    const cashMap = new Map<string, number>();
    for (const row of cashRows) {
      cashMap.set(formatDate(new Date(row.as_of_date)), Number(row.operating_cash) || 0);
    }

    // Get latest debt instruments (latest row per instrument)
    const debtRows = await query<DebtRow>(
      `SELECT DISTINCT ON (name) name, issue_date, maturity, coupon, notional,
              market_value, price, conversion_price, yield, bitcoin_par, put_date
       FROM investor_analytics_debt
       ORDER BY name, trade_date DESC`
    );

    // Get latest stats
    const statsRows = await query<StatsRow>(
      `SELECT cash, operating_cash, debt, pref, btc_holdings, basic_shares_outstanding, debt_years
       FROM investor_analytics_mstr_stats_history
       ORDER BY as_of_date DESC
       LIMIT 1`
    );

    const latestStats = statsRows[0];

    // Build history with cash filled from stats where available
    let lastKnownCash = 0;
    const history = mstrRows.map((row) => {
      const dateStr = formatDate(new Date(row.timestamp));
      const cash = cashMap.get(dateStr);
      if (cash !== undefined) lastKnownCash = cash;
      return {
        date: dateStr,
        debt: Number(row.debt),
        pref: Number(row.pref),
        btcNav: Number(row.btc_nav),
        marketCap: Number(row.market_cap),
        cash: cash !== undefined ? cash : lastKnownCash,
        debtPrefByBtcNav: Number(row.debt_pref_by_btc_nav),
      };
    });

    return NextResponse.json({
      history,
      debt: debtRows.map((row) => ({
        name: row.name,
        issueDate: row.issue_date ? formatDate(new Date(row.issue_date)) : null,
        maturity: row.maturity ? formatDate(new Date(row.maturity)) : null,
        coupon: Number(row.coupon),
        notional: Number(row.notional),
        marketValue: Number(row.market_value),
        price: Number(row.price),
        conversionPrice: Number(row.conversion_price),
        yield: Number(row.yield),
        btcPar: Number(row.bitcoin_par),
        putDate: row.put_date ? formatDate(new Date(row.put_date)) : null,
      })),
      latestStats: latestStats
        ? {
            cash: Number(latestStats.operating_cash) || Number(latestStats.cash) || 0,
            debt: Number(latestStats.debt),
            pref: Number(latestStats.pref),
            btcHoldings: Number(latestStats.btc_holdings),
            basicShares: Number(latestStats.basic_shares_outstanding),
            debtYears: Number(latestStats.debt_years),
          }
        : null,
    });
  } catch (error) {
    console.error("Capital Structure API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
