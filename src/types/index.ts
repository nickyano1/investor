export interface OverviewData {
  mstr: {
    price: number;
    prevClose: number;
    changePercent: number;
    mnav: number;
    marketCap: number;
    btcNav: number;
  };
  btc: {
    price: number;
    prevClose: number;
    changePercent: number;
    holdings: number;
    nav: number;
  };
  strc: {
    price: number;
    prevClose: number;
    changePercent: number;
    effectiveYield: number;
    nextPayoutDate: string;
    dividend: number;
  };
}

export interface MstrDayData {
  date: string;
  close: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  marketCap: number;
  btcNav: number;
  mnav: number;
  btcPrice: number;
  btcCount: number;
  btcPerShare: number;
  btcValuePerShare: number;
  debt: number;
  pref: number;
  debtPrefByBtcNav: number;
  volatility30d: number;
  enterpriseValue: number;
  return3m: number | null;
  return1y: number | null;
}

export interface BtcPurchase {
  date: string;
  title: string;
  btcAcquired: number;
  btcHoldings: number;
  purchasePrice: number;
  avgCost: number;
  acquisitionCost: number;
  btcYieldQtd: number;
  btcYieldYtd: number;
  btcDollarGainQtd: number;
  btcDollarGainYtd: number;
  btcNav: number;
}

export interface BtcTreasuryData {
  purchases: BtcPurchase[];
  latestStats: {
    btcHoldings: number;
    btcYieldQtd: number;
    btcYieldYtd: number;
    btcGainQtd: number;
    btcGainYtd: number;
    avgCost: number;
  };
  btcPriceHistory: { date: string; close: number }[];
}

export interface StrcDayData {
  date: string;
  close: number;
  effectiveYield: number;
  volatility30d: number;
  mstrCorrelation: number;
  btcCorrelation: number;
  spyCorrelation: number;
  spprefCorrelation: number;
  dividend: number;
  nextPayoutDate: string;
  notional: number;
  lifetimeReturn: number;
  return3m: number | null;
  return1y: number | null;
  marketCap: number;
  tradingVolume: number;
}

export interface StrcData {
  history: StrcDayData[];
  benchmarks: {
    hyg: { date: string; close: number }[];
    pff: { date: string; close: number }[];
  };
}

export interface DebtInstrument {
  name: string;
  issueDate: string;
  maturity: string;
  coupon: number;
  notional: number;
  marketValue: number;
  price: number;
  conversionPrice: number;
  yield: number;
  btcPar: number;
  putDate: string;
}

export interface CapitalStructureData {
  history: {
    date: string;
    debt: number;
    pref: number;
    btcNav: number;
    marketCap: number;
    cash: number;
    debtPrefByBtcNav: number;
  }[];
  debt: DebtInstrument[];
  latestStats: {
    cash: number;
    debt: number;
    pref: number;
    btcHoldings: number;
    basicShares: number;
    debtYears: number;
  };
}

export interface ComparisonData {
  series: {
    ticker: string;
    data: { date: string; normalizedReturn: number }[];
  }[];
}
