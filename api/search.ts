/**
 * GET /api/search?index=1 — compact search index of the top 1000 coins (4 upstream calls,
 *   CDN-cached for 10 min). The client searches it locally: instant and nearly free.
 * GET /api/search?q=apt — whole-market fallback via CoinGecko /search (+ prices), used only when
 *   the index has no match. CDN-cached per query for 10 min.
 */
import type { Coin } from '../src/types/market';
import { buildCoinsByIds, CG_CHANGES, fetchJsonCached, normalizeCoinGecko, requestDeadline } from './markets.js';

const LIMIT = 8;
const INDEX_PAGES = 4; // × 250 = top 1000

interface CgSearchCoin {
  id?: unknown;
  market_cap_rank?: unknown;
}

/** index entries are full Coin objects without history (sparkline is fetched on pick) */
export async function buildIndex(): Promise<Coin[]> {
  const deadline = requestDeadline();
  const pages = await Promise.allSettled(
    Array.from({ length: INDEX_PAGES }, (_, i) =>
      fetchJsonCached(
        'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250' +
          `&page=${i + 1}&sparkline=false&${CG_CHANGES}`,
        300_000,
        deadline,
      ),
    ),
  );
  const coins: Coin[] = [];
  pages.forEach((p, i) => {
    if (p.status === 'fulfilled') {
      for (const c of normalizeCoinGecko(p.value, i + 1)) coins.push({ ...c, sparkline: [], sparklineSynthetic: true });
    }
  });
  if (!coins.length) throw new Error('CoinGecko index unavailable');
  return coins;
}

export async function searchMarket(q: string): Promise<Coin[]> {
  // /search, then /coins/markets, then short-period enrichment: three calls in a row on one budget
  const deadline = requestDeadline();
  const raw = (await fetchJsonCached(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(q)}`, 600_000, deadline)) as {
    coins?: CgSearchCoin[];
  };
  const ranked = (raw.coins ?? [])
    .filter((c): c is { id: string; market_cap_rank: number } => typeof c.id === 'string' && typeof c.market_cap_rank === 'number')
    .slice(0, LIMIT);
  if (!ranked.length) return [];
  const coins = await buildCoinsByIds(ranked.map((c) => c.id), deadline);
  const order = new Map(ranked.map((c, i) => [c.id, i]));
  return coins.sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
}

const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);

interface ApiRequest {
  query?: Record<string, string | string[] | undefined>;
}
interface ApiResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    if (one(req.query?.index)) {
      const coins = await buildIndex();
      res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
      res.status(200).json({ coins, updatedAt: Date.now() });
      return;
    }
    const raw = one(req.query?.q);
    const q = typeof raw === 'string' ? raw.trim().toLowerCase().slice(0, 40) : '';
    if (q.length < 2) {
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      res.status(200).json({ coins: [] });
      return;
    }
    const coins = await searchMarket(q);
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1800');
    res.status(200).json({ coins });
  } catch (err) {
    res.setHeader('Cache-Control', 'public, s-maxage=15');
    res.status(502).json({ error: err instanceof Error ? err.message : 'Upstream error' });
  }
}
