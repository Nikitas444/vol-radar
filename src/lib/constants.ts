import type { Timeframe } from '../types/market';

export const TIMEFRAMES: Timeframe[] = ['1h', '24h', '7d', '30d'];

export const TF_LABEL: Record<Timeframe, string> = { '1h': '1H', '24h': '24H', '7d': '7D', '30d': '30D' };

/** Vol/MCap turnover considered anomalous */
export const HOT_RATIO = 0.25;
/** absolute 1h move (%) considered a sharp jump */
export const HOT_1H = 4;

/** rank pages of 100 coins, like cryptobubbles.net; kept at 3 to stay well inside free CoinGecko limits */
export const PAGES = [1, 2, 3] as const;
export type Page = (typeof PAGES)[number];
export const pageRange = (p: number): string => `${(p - 1) * 100 + 1}–${p * 100}`;

export const REFRESH_INTERVAL_MS = 60_000;
export const MANUAL_COOLDOWN_MS = 15_000;
