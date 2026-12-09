import type { Coin, TrendingCoin } from '../types/market';

/** trending list indexed for lookups: by CoinGecko id, and by ticker for coins that carry no such id */
export interface TrendIndex {
  byId: ReadonlyMap<string, number>;
  bySymbol: ReadonlyMap<string, number>;
  size: number;
}

export const EMPTY_TRENDS: TrendIndex = { byId: new Map(), bySymbol: new Map(), size: 0 };

export function buildTrendIndex(list: TrendingCoin[]): TrendIndex {
  if (!list.length) return EMPTY_TRENDS;
  const byId = new Map<string, number>();
  const bySymbol = new Map<string, number>();
  for (const c of list) {
    byId.set(c.id, c.position);
    if (!bySymbol.has(c.symbol)) bySymbol.set(c.symbol, c.position);
  }
  return { byId, bySymbol, size: list.length };
}

/**
 * Place of a coin in the trending list (1 = most searched) or null.
 * Coins from the backup provider have no CoinGecko id: those are matched by ticker.
 */
export function trendPosition(coin: Coin, index: TrendIndex): number | null {
  if (!index.size) return null;
  if (coin.geckoId) return index.byId.get(coin.geckoId) ?? null;
  return index.bySymbol.get(coin.symbol) ?? null;
}
