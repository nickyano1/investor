import { NextResponse } from "next/server";
import { query } from "@/lib/db";

interface MstrRow {
  timestamp: string;
  close: number;
  mnav: number;
  market_cap: number;
  btc_nav: number;
  btc_price: number;
  btc_count: number;
}

interface StrcRow {
  timestamp: string;
  close: number;
  effective_yield: number;
  next_payout_date: string;
  dividend: number;
}

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const mstrRows = await query<MstrRow>(
      `SELECT timestamp, close, mnav, market_cap, btc_nav, btc_price, btc_count
       FROM investor_analytics_price_history_1day_mstr
       ORDER BY timestamp DESC
       LIMIT 2`
    );

    const strcRows = await query<StrcRow>(
      `SELECT timestamp, close, effective_yield, next_payout_date, dividend
       FROM investor_analytics_price_history_1day_strc
       ORDER BY timestamp DESC
       LIMIT 2`
    );

    const mstrLatest = mstrRows[0];
    const mstrPrev = mstrRows[1];
    const strcLatest = strcRows[0];
    const strcPrev = strcRows[1];

    if (!mstrLatest || !strcLatest) {
      return NextResponse.json({ error: "No data available" }, { status: 404 });
    }

    const mstrClose = Number(mstrLatest.close);
    const mstrPrevClose = mstrPrev ? Number(mstrPrev.close) : mstrClose;
    const btcPrice = Number(mstrLatest.btc_price);
    const btcPrevPrice = mstrPrev ? Number(mstrPrev.btc_price) : btcPrice;
    const strcClose = Number(strcLatest.close);
    const strcPrevClose = strcPrev ? Number(strcPrev.close) : strcClose;

    return NextResponse.json({
      mstr: {
        price: mstrClose,
        prevClose: mstrPrevClose,
        changePercent: mstrPrevClose ? ((mstrClose - mstrPrevClose) / mstrPrevClose) * 100 : 0,
        mnav: Number(mstrLatest.mnav),
        marketCap: Number(mstrLatest.market_cap),
        btcNav: Number(mstrLatest.btc_nav),
      },
      btc: {
        price: btcPrice,
        prevClose: btcPrevPrice,
        changePercent: btcPrevPrice ? ((btcPrice - btcPrevPrice) / btcPrevPrice) * 100 : 0,
        holdings: Number(mstrLatest.btc_count),
        nav: Number(mstrLatest.btc_nav),
      },
      strc: {
        price: strcClose,
        prevClose: strcPrevClose,
        changePercent: strcPrevClose ? ((strcClose - strcPrevClose) / strcPrevClose) * 100 : 0,
        effectiveYield: Number(strcLatest.effective_yield),
        nextPayoutDate: strcLatest.next_payout_date,
        dividend: Number(strcLatest.dividend),
      },
    });
  } catch (error) {
    console.error("Overview API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}
