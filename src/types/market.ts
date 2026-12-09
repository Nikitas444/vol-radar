export type Timeframe = '1h' | '24h' | '7d' | '30d';
export type SizeMetric = 'marketCap' | 'volume' | 'change';
export type ViewMode = 'physics' | 'quadrant' | 'table';
export type CanvasMode = Exclude<ViewMode, 'table'>;

/** live — fresh upstream response; cached — served from warm in-memory cache;
 *  fallback — secondary provider (CoinPaprika); mock — built-in generator. */
export type DataSource = 'live' | 'cached' | 'fallback' | 'mock';
export type DataProvider = 'coingecko' | 'coinpaprika' | 'mock';

export interface Coin {
  /** provider-specific unique id */
  id: string;
  /** CoinGecko slug when known (used for deep links) */
  geckoId: string | null;
  symbol: string;
  name: string;
  image: string | null;
  rank: number;
  price: number;
  marketCap: number;
  volume24h: number;
  change: Record<Timeframe, number | null>;
  /** 7d price series, oldest → newest */
  sparkline: number[];
  /** true when the series was interpolated from % changes (no real history) */
  sparklineSynthetic: boolean;
  isStable: boolean;
}

export type SentimentLabel = 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';

export interface Sentiment {
  /** 0..100 */
  index: number;
  label: SentimentLabel;
  /** market-cap weighted % change of top non-stable coins */
  weightedChange: Record<Timeframe, number>;
  /** % of top coins that are up over 24h */
  breadth: number;
}

export interface MarketsResponse {
  coins: Coin[];
  updatedAt: number;
  source: DataSource;
  provider: DataProvider;
  sentiment: Sentiment;
  note?: string;
}
