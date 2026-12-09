import type { SizeMetric, Timeframe, ViewMode } from '../types/market';

export const TIMEFRAMES: Timeframe[] = ['1h', '24h', '7d', '30d'];

export const TF_LABEL: Record<Timeframe, string> = { '1h': '1H', '24h': '24H', '7d': '7D', '30d': '30D' };

export const METRIC_LABEL: Record<SizeMetric, string> = {
  marketCap: 'Market Cap',
  volume: 'Volume 24h',
  change: 'Price Change %',
};

export const VIEW_LABEL: Record<ViewMode, string> = {
  physics: 'Bubbles',
  quadrant: 'Matrix',
  table: 'Table',
};

/** Vol/MCap turnover considered anomalous */
export const HOT_RATIO = 0.25;
/** absolute 1h move (%) considered a sharp jump */
export const HOT_1H = 4;

export const REFRESH_INTERVAL_MS = 60_000;
export const MANUAL_COOLDOWN_MS = 15_000;
