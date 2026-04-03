import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

interface Alert {
  id: string;
  severity: "critical" | "warning" | "info";
  category: string;
  title: string;
  detail: string;
}

// Thresholds — tuned for what an MSTR/STRC investor would care about
const VOLUME_Z_THRESHOLD = 1.5; // 1.5 standard deviations above mean
const MSTR_MOVE_PCT = 3; // daily move > 3%
const BTC_MOVE_PCT = 3;
const STRC_MOVE_PCT = 1; // preferred equity should be very stable
const MNAV_LOW = 1.2; // mNAV below 1.2x is compressing hard
const MNAV_HIGH = 2.5; // mNAV getting euphoric
const LEVERAGE_HIGH = 0.35; // debt+pref > 35% of BTC NAV
const STRC_PRICE_BAND = 3; // STRC should trade near $100 par — flag if $3+ away
const VOLATILITY_HIGH = 60; // 30d vol above 60% is elevated
const BTC_PURCHASE_DAYS = 14; // flag recent purchases within 14 days
const YIELD_CHANGE_PCT = 5; // effective yield changed >5% from 30d avg

export async function GET() {
  const alerts: Alert[] = [];

  try {
    // 1. MSTR: recent 60 trading days for volume/price z-scores
    const mstrRows = await query<{
      timestamp: string;
      close: number;
      volume: number;
      mnav: number;
      debt_pref_by_btc_nav: number;
      "30d_historic_volatility": number;
    }>(
      `SELECT timestamp, close, volume, mnav, debt_pref_by_btc_nav, "30d_historic_volatility"
       FROM investor_analytics_price_history_1day_mstr
       ORDER BY timestamp DESC
       LIMIT 60`
    );

    // 2. STRC: recent 60 trading days
    const strcRows = await query<{
      timestamp: string;
      close: number;
      trading_volume: number;
      effective_yield: number;
    }>(
      `SELECT timestamp, close, trading_volume, effective_yield
       FROM investor_analytics_price_history_1day_strc
       ORDER BY timestamp DESC
       LIMIT 60`
    );

    // 3. Recent BTC purchases
    const purchaseRows = await query<{
      reported_date: string;
      title: string;
      btc_acquisitions: number;
      purchase_price: number;
    }>(
      `SELECT reported_date, title, btc_acquisitions, purchase_price
       FROM investor_analytics_btc_purchases
       ORDER BY reported_date DESC
       LIMIT 5`
    );

    // 4. Convertible debt — check which are close to being in/out of money
    const debtRows = await query<{
      name: string;
      conversion_price: number;
      maturity: string;
      notional: number;
    }>(
      `SELECT DISTINCT ON (name) name, conversion_price, maturity, notional
       FROM investor_analytics_debt
       ORDER BY name, trade_date DESC`
    );

    if (mstrRows.length < 2 || strcRows.length < 2) {
      return NextResponse.json({ alerts });
    }

    const mstrLatest = mstrRows[0];
    const mstrPrev = mstrRows[1];
    const strcLatest = strcRows[0];
    const strcPrev = strcRows[1];

    // --- MSTR Price Move ---
    const mstrClose = Number(mstrLatest.close);
    const mstrPrevClose = Number(mstrPrev.close);
    const mstrDailyMove =
      ((mstrClose - mstrPrevClose) / mstrPrevClose) * 100;
    if (Math.abs(mstrDailyMove) >= MSTR_MOVE_PCT) {
      alerts.push({
        id: "mstr-move",
        severity: Math.abs(mstrDailyMove) >= 10 ? "critical" : "warning",
        category: "MSTR",
        title: `MSTR ${mstrDailyMove > 0 ? "up" : "down"} ${Math.abs(mstrDailyMove).toFixed(1)}% today`,
        detail: `$${mstrPrevClose.toFixed(2)} → $${mstrClose.toFixed(2)}`,
      });
    }

    // --- MSTR Volume Spike ---
    const mstrVolumes = mstrRows.map((r) => Number(r.volume)).filter((v) => v > 0);
    if (mstrVolumes.length >= 10) {
      const mean = mstrVolumes.slice(1).reduce((a, b) => a + b, 0) / (mstrVolumes.length - 1);
      const std = Math.sqrt(
        mstrVolumes.slice(1).reduce((a, v) => a + (v - mean) ** 2, 0) / (mstrVolumes.length - 2)
      );
      if (std > 0) {
        const zScore = (mstrVolumes[0] - mean) / std;
        if (zScore >= VOLUME_Z_THRESHOLD) {
          alerts.push({
            id: "mstr-volume",
            severity: zScore >= 3 ? "warning" : "info",
            category: "MSTR",
            title: `MSTR volume ${zScore.toFixed(1)}x above normal`,
            detail: `${(mstrVolumes[0] / 1e6).toFixed(1)}M shares vs ${(mean / 1e6).toFixed(1)}M avg`,
          });
        }
      }
    }

    // --- mNAV Alerts ---
    const mnav = Number(mstrLatest.mnav);
    if (mnav <= MNAV_LOW) {
      alerts.push({
        id: "mnav-low",
        severity: mnav <= 1.0 ? "critical" : "warning",
        category: "MSTR",
        title: `mNAV at ${mnav.toFixed(2)}x — ${mnav <= 1.0 ? "below" : "near"} par`,
        detail:
          mnav <= 1.0
            ? "Trading below Bitcoin NAV — market is pricing in discount"
            : "Premium is compressing toward par",
      });
    } else if (mnav >= MNAV_HIGH) {
      alerts.push({
        id: "mnav-high",
        severity: "info",
        category: "MSTR",
        title: `mNAV at ${mnav.toFixed(2)}x — elevated premium`,
        detail: "High premium to NAV, historically tends to mean-revert",
      });
    }

    // --- Volatility ---
    const vol = Number(mstrLatest["30d_historic_volatility"]) * 100;
    if (vol >= VOLATILITY_HIGH) {
      alerts.push({
        id: "mstr-vol",
        severity: "warning",
        category: "MSTR",
        title: `30d volatility at ${vol.toFixed(0)}%`,
        detail: "Extreme volatility — expect large daily swings",
      });
    }

    // --- Leverage Ratio ---
    const leverage = Number(mstrLatest.debt_pref_by_btc_nav);
    if (leverage >= LEVERAGE_HIGH) {
      alerts.push({
        id: "leverage-high",
        severity: leverage >= 0.6 ? "critical" : "warning",
        category: "Capital",
        title: `Leverage ratio at ${(leverage * 100).toFixed(0)}%`,
        detail: `Debt+Pref exceeds ${(leverage * 100).toFixed(0)}% of BTC NAV`,
      });
    }

    // --- BTC Price Move ---
    // BTC price is embedded in MSTR data
    const mstrRowsForBtc = await query<{ btc_price: number }>(
      `SELECT btc_price FROM investor_analytics_price_history_1day_mstr
       ORDER BY timestamp DESC LIMIT 2`
    );
    if (mstrRowsForBtc.length >= 2) {
      const btcNow = Number(mstrRowsForBtc[0].btc_price);
      const btcPrev = Number(mstrRowsForBtc[1].btc_price);
      const btcMove = ((btcNow - btcPrev) / btcPrev) * 100;
      if (Math.abs(btcMove) >= BTC_MOVE_PCT) {
        alerts.push({
          id: "btc-move",
          severity: Math.abs(btcMove) >= 10 ? "critical" : "warning",
          category: "BTC",
          title: `BTC ${btcMove > 0 ? "up" : "down"} ${Math.abs(btcMove).toFixed(1)}% today`,
          detail: `$${btcPrev.toLocaleString("en-US", { maximumFractionDigits: 0 })} → $${btcNow.toLocaleString("en-US", { maximumFractionDigits: 0 })}`,
        });
      }
    }

    // --- STRC Price Off Par ---
    const strcClose = Number(strcLatest.close);
    const strcDeviation = strcClose - 100;
    if (Math.abs(strcDeviation) >= STRC_PRICE_BAND) {
      alerts.push({
        id: "strc-par",
        severity: Math.abs(strcDeviation) >= 10 ? "warning" : "info",
        category: "STRC",
        title: `STRC trading $${Math.abs(strcDeviation).toFixed(2)} ${strcDeviation > 0 ? "above" : "below"} par`,
        detail: `At $${strcClose.toFixed(2)} vs $100 par value`,
      });
    }

    // --- STRC Price Move ---
    const strcPrevClose = Number(strcPrev.close);
    const strcDailyMove =
      ((strcClose - strcPrevClose) / strcPrevClose) * 100;
    if (Math.abs(strcDailyMove) >= STRC_MOVE_PCT) {
      alerts.push({
        id: "strc-move",
        severity: Math.abs(strcDailyMove) >= 5 ? "warning" : "info",
        category: "STRC",
        title: `STRC ${strcDailyMove > 0 ? "up" : "down"} ${Math.abs(strcDailyMove).toFixed(1)}% today`,
        detail: `Preferred equity moved more than expected ($${strcPrevClose.toFixed(2)} → $${strcClose.toFixed(2)})`,
      });
    }

    // --- STRC Volume Spike ---
    const strcVolumes = strcRows
      .map((r) => Number(r.trading_volume))
      .filter((v) => v > 0);
    if (strcVolumes.length >= 10) {
      const mean =
        strcVolumes.slice(1).reduce((a, b) => a + b, 0) /
        (strcVolumes.length - 1);
      const std = Math.sqrt(
        strcVolumes
          .slice(1)
          .reduce((a, v) => a + (v - mean) ** 2, 0) /
          (strcVolumes.length - 2)
      );
      if (std > 0) {
        const zScore = (strcVolumes[0] - mean) / std;
        if (zScore >= VOLUME_Z_THRESHOLD) {
          alerts.push({
            id: "strc-volume",
            severity: zScore >= 3 ? "warning" : "info",
            category: "STRC",
            title: `STRC volume ${zScore.toFixed(1)}x above normal`,
            detail: `${(strcVolumes[0] / 1e6).toFixed(2)}M shares vs ${(mean / 1e6).toFixed(2)}M avg`,
          });
        }
      }
    }

    // --- STRC Yield Shift ---
    const yieldValues = strcRows
      .map((r) => Number(r.effective_yield))
      .filter((v) => v > 0);
    if (yieldValues.length >= 10) {
      const yieldAvg30 =
        yieldValues.slice(1, 31).reduce((a, b) => a + b, 0) /
        Math.min(yieldValues.length - 1, 30);
      const yieldChange =
        ((yieldValues[0] - yieldAvg30) / yieldAvg30) * 100;
      if (Math.abs(yieldChange) >= YIELD_CHANGE_PCT) {
        alerts.push({
          id: "strc-yield",
          severity: "info",
          category: "STRC",
          title: `STRC yield ${yieldChange > 0 ? "up" : "down"} ${Math.abs(yieldChange).toFixed(0)}% from 30d avg`,
          detail: `${(yieldValues[0] * 100).toFixed(1)}% vs ${(yieldAvg30 * 100).toFixed(1)}% avg`,
        });
      }
    }

    // --- Recent BTC Purchases ---
    if (purchaseRows.length > 0) {
      const now = new Date();
      const recentPurchases = purchaseRows.filter((p) => {
        const purchaseDate = new Date(p.reported_date);
        const daysDiff =
          (now.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff <= BTC_PURCHASE_DAYS;
      });
      if (recentPurchases.length > 0) {
        const totalBtc = recentPurchases.reduce(
          (sum, p) => sum + Number(p.btc_acquisitions),
          0
        );
        const avgPrice =
          recentPurchases.reduce(
            (sum, p) =>
              sum + Number(p.purchase_price) * Number(p.btc_acquisitions),
            0
          ) / totalBtc;
        alerts.push({
          id: "btc-purchase",
          severity: "info",
          category: "BTC",
          title: `Strategy bought ${totalBtc.toLocaleString("en-US")} BTC in the last ${BTC_PURCHASE_DAYS} days`,
          detail: `Avg price ~$${avgPrice.toLocaleString("en-US", { maximumFractionDigits: 0 })}`,
        });
      }
    }

    // --- mNAV Trend (compare to 30d average) ---
    const mnavValues = mstrRows.map((r) => Number(r.mnav)).filter((v) => v > 0);
    if (mnavValues.length >= 20) {
      const mnavAvg30 =
        mnavValues.slice(1, 31).reduce((a, b) => a + b, 0) /
        Math.min(mnavValues.length - 1, 30);
      const mnavChange = ((mnavValues[0] - mnavAvg30) / mnavAvg30) * 100;
      if (Math.abs(mnavChange) >= 15) {
        alerts.push({
          id: "mnav-trend",
          severity: "info",
          category: "MSTR",
          title: `mNAV ${mnavChange < 0 ? "down" : "up"} ${Math.abs(mnavChange).toFixed(0)}% from 30d avg`,
          detail: `${mnavValues[0].toFixed(2)}x vs ${mnavAvg30.toFixed(2)}x average`,
        });
      }
    }

    // --- Convertible Debt Near Money ---
    if (debtRows.length > 0) {
      for (const d of debtRows) {
        const convPrice = Number(d.conversion_price);
        if (convPrice <= 0) continue;
        const distance = ((convPrice - mstrClose) / mstrClose) * 100;
        // Flag converts within 30% of money
        if (Math.abs(distance) <= 30) {
          const isIn = mstrClose >= convPrice;
          alerts.push({
            id: `debt-${d.name.replace(/\s+/g, "-").toLowerCase()}`,
            severity: isIn ? "info" : "info",
            category: "Capital",
            title: `${d.name} ${isIn ? "in" : "near"} the money`,
            detail: isIn
              ? `MSTR $${mstrClose.toFixed(0)} is ${Math.abs(distance).toFixed(0)}% above $${convPrice.toFixed(0)} strike`
              : `Needs ${Math.abs(distance).toFixed(0)}% move to $${convPrice.toFixed(0)} strike`,
          });
        }
      }
    }

    // Sort: critical first, then warning, then info
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    return NextResponse.json({ alerts });
  } catch (error) {
    console.error("Alerts API error:", error);
    return NextResponse.json({ alerts });
  }
}
