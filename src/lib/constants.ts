import type { Timeframe } from '../types/market';

export const TIMEFRAMES: Timeframe[] = ['15m', '30m', '1h', '6h', '12h', '24h', '7d', '14d', '30d', '1y'];
/** classic columns (table, coin panel tiles) */
export const CORE_TFS: Timeframe[] = ['1h', '24h', '7d', '30d'];
/** short periods come from CoinPaprika / Binance (not CoinGecko) and may be missing for some coins */
export const SHORT_TFS: Timeframe[] = ['15m', '30m', '6h', '12h'];

export const TF_LABEL: Record<Timeframe, string> = {
  '15m': '15M',
  '30m': '30M',
  '1h': '1H',
  '6h': '6H',
  '12h': '12H',
  '24h': '24H',
  '7d': '7D',
  '14d': '14D',
  '30d': '30D',
  '1y': '1Y',
};

/** Vol/MCap turnover considered anomalous */
export const HOT_RATIO = 0.25;
/** absolute 1h move (%) considered a sharp jump */
export const HOT_1H = 4;

/** rank pages of 100 coins, like cryptobubbles.net; kept at 3 to stay well inside free CoinGecko limits */
export const PAGES = [1, 2, 3] as const;
export type Page = (typeof PAGES)[number];
export const pageRange = (p: number): string => `${(p - 1) * 100 + 1}–${p * 100}`;
/** every rank page at once: what the filters (hot, gainers, categories, watchlist) look through */
export const ALL_RANGE = `1–${PAGES.length * 100}`;

export const REFRESH_INTERVAL_MS = 60_000;
export const MANUAL_COOLDOWN_MS = 15_000;
