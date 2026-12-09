import type { Coin, TrendingCoin } from '../types/market';

const isCoinList = (v: unknown): v is { coins: Coin[] } =>
  !!v && typeof v === 'object' && Array.isArray((v as { coins?: unknown }).coins);

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`API responded ${res.status}`);
  return res.json();
}

/** whole-market search (CoinGecko), with prices */
export async function searchMarket(q: string, signal?: AbortSignal): Promise<Coin[]> {
  const json = await getJson(`/api/search?q=${encodeURIComponent(q.trim().toLowerCase())}`, signal);
  return isCoinList(json) ? json.coins : [];
}

let indexPromise: Promise<Coin[]> | null = null;
let indexAt = 0;

/** top-1000 search index (no history); loaded once on first search, refreshed every 10 min */
export function loadSearchIndex(): Promise<Coin[]> {
  if (!indexPromise || Date.now() - indexAt > 600_000) {
    indexAt = Date.now();
    indexPromise = getJson('/api/search?index=1')
      .then((json) => (isCoinList(json) ? json.coins : []))
      .catch(() => {
        indexPromise = null; // retry on next search
        return [];
      });
  }
  return indexPromise;
}

/** specific coins by CoinGecko id — for coins outside the loaded rank pages */
export async function fetchCoinsByIds(ids: string[], signal?: AbortSignal): Promise<Coin[]> {
  const list = [...new Set(ids)].sort().slice(0, 50);
  if (!list.length) return [];
  const json = await getJson(`/api/markets?ids=${list.map(encodeURIComponent).join(',')}`, signal);
  return isCoinList(json) ? json.coins : [];
}

/** coins searched for the most on CoinGecko right now, most searched first; empty when unavailable */
export async function fetchTrending(signal?: AbortSignal): Promise<TrendingCoin[]> {
  const json = (await getJson('/api/trending', signal)) as { coins?: unknown };
  if (!Array.isArray(json.coins)) return [];
  return json.coins.filter(
    (c): c is TrendingCoin => !!c && typeof c.id === 'string' && typeof c.symbol === 'string' && typeof c.position === 'number',
  );
}

export type ChartDays = 1 | 7 | 30 | 365;
export type PricePoint = [time: number, price: number];

const chartCache = new Map<string, { at: number; prices: PricePoint[] }>();

export async function fetchChart(id: string, days: ChartDays, signal?: AbortSignal): Promise<PricePoint[]> {
  const key = `${id}:${days}`;
  const hit = chartCache.get(key);
  if (hit && Date.now() - hit.at < (days <= 7 ? 120_000 : 900_000)) return hit.prices;
  const json = (await getJson(`/api/chart?id=${encodeURIComponent(id)}&days=${days}`, signal)) as { prices?: unknown };
  const prices = Array.isArray(json.prices) ? (json.prices as PricePoint[]) : [];
  chartCache.set(key, { at: Date.now(), prices });
  return prices;
}
