export type Timeframe = '15m' | '30m' | '1h' | '6h' | '12h' | '24h' | '7d' | '14d' | '30d' | '1y';
/** what a bubble's area represents */
export type SizeMetric = 'marketCap' | 'volume' | 'change' | 'turnover' | 'rank';
/** second line of text inside a bubble */
export type ContentMetric = 'change' | 'price' | 'marketCap' | 'volume' | 'turnover' | 'rank' | 'name';
/** bubble colouring */
export type ColorMode = 'change' | 'turnover' | 'neutral';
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
  /** % price change; null when no source has data for that period */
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

/** a coin from CoinGecko's "trending searches" list */
export interface TrendingCoin {
  /** CoinGecko id */
  id: string;
  symbol: string;
  name: string;
  /** market-cap rank, null when CoinGecko has none */
  rank: number | null;
  /** 1 = searched for the most */
  position: number;
}
