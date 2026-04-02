import { NextResponse } from "next/server";
import { query } from "@/lib/db";

interface PurchaseRow {
  reported_date: string;
  title: string;
  btc_acquisitions: number;
  btc_holdings: number;
  purchase_price: number;
  avg_btc_cost: number;
  acquisition_cost: number;
  btc_yield_qtd: number;
  btc_yield_ytd: number;
  btc_dollar_gain_qtd: number;
  btc_dollar_gain_ytd: number;
  bitcoin_nav: number;
}

interface StatsRow {
  btc_holdings: number;
  btc_yield_qtd: number;
  btc_yield_ytd: number;
  btc_gain_qtd: number;
  btc_gain_ytd: number;
}

interface BtcPriceRow {
  timestamp: string;
  close: number;
}

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const purchases = await query<PurchaseRow>(
      `SELECT reported_date, title, btc_acquisitions, btc_holdings, purchase_price,
              avg_btc_cost, acquisition_cost, btc_yield_qtd, btc_yield_ytd,
              btc_dollar_gain_qtd, btc_dollar_gain_ytd, bitcoin_nav
       FROM investor_analytics_btc_purchases
       ORDER BY reported_date ASC`
    );

    const statsRows = await query<StatsRow>(
      `SELECT btc_holdings, btc_yield_qtd, btc_yield_ytd, btc_gain_qtd, btc_gain_ytd
       FROM investor_analytics_mstr_stats_history
       ORDER BY as_of_date DESC
       LIMIT 1`
    );

    // Get earliest purchase date for BTC price history range
    const earliestDate = purchases.length > 0 ? new Date(purchases[0].reported_date) : new Date();
    const priceStartDate = new Date(earliestDate.getTime() - 30 * 24 * 60 * 60 * 1000);

    const btcPriceHistory = await query<BtcPriceRow>(
      `SELECT timestamp, close
       FROM investor_analytics_price_history_1day
       WHERE ticker = 'BTC' AND timestamp >= $1
       ORDER BY timestamp ASC`,
      [formatDate(priceStartDate)]
    );

    const latestPurchase = purchases.length > 0 ? purchases[purchases.length - 1] : null;
    const latestStats = statsRows[0];

    return NextResponse.json({
      purchases: purchases.map((row) => ({
        date: formatDate(new Date(row.reported_date)),
        title: row.title,
        btcAcquired: Number(row.btc_acquisitions),
        btcHoldings: Number(row.btc_holdings),
        purchasePrice: Number(row.purchase_price),
        avgCost: Number(row.avg_btc_cost),
        acquisitionCost: Number(row.acquisition_cost),
        btcYieldQtd: Number(row.btc_yield_qtd),
        btcYieldYtd: Number(row.btc_yield_ytd),
        btcDollarGainQtd: Number(row.btc_dollar_gain_qtd),
        btcDollarGainYtd: Number(row.btc_dollar_gain_ytd),
        btcNav: Number(row.bitcoin_nav),
      })),
      latestStats: latestStats
        ? {
            btcHoldings: Number(latestStats.btc_holdings),
            btcYieldQtd: Number(latestStats.btc_yield_qtd),
            btcYieldYtd: Number(latestStats.btc_yield_ytd),
            btcGainQtd: Number(latestStats.btc_gain_qtd),
            btcGainYtd: Number(latestStats.btc_gain_ytd),
            avgCost: latestPurchase ? Number(latestPurchase.avg_btc_cost) : 0,
          }
        : null,
      btcPriceHistory: btcPriceHistory.map((row) => ({
        date: formatDate(new Date(row.timestamp)),
        close: Number(row.close),
      })),
    });
  } catch (error) {
    console.error("BTC Purchases API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
