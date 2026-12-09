/**
 * GET /api/trending — coins people search for most on CoinGecko right now (/search/trending).
 *
 * The list changes slowly, so it is cached on the CDN for 10 minutes. It is an extra, never a
 * dependency: when CoinGecko does not answer, the last good list is served, or an empty one.
 */
import type { TrendingCoin } from '../src/types/market';
import { fetchJson } from './markets.js';

const TRENDING_URL = 'https://api.coingecko.com/api/v3/search/trending';
const TIMEOUT_MS = 4_000;
/** a warm instance does not ask the upstream more often than this */
const FRESH_MS = 300_000;
/** an older list than this is no longer "trending now": better none */
const STALE_MS = 6 * 3_600_000;

let memory: { at: number; coins: TrendingCoin[] } | null = null;

/** tolerant of junk: rows without an id or ticker are dropped, positions follow CoinGecko's `score` */
export function normalizeTrending(raw: unknown): TrendingCoin[] {
  const rows = (raw as { coins?: unknown } | null)?.coins;
  if (!Array.isArray(rows)) throw new Error('CoinGecko trending: unexpected payload');
  const seen = new Set<string>();
  const out: (TrendingCoin & { order: number })[] = [];
  rows.forEach((row, i) => {
    const item = (row as { item?: Record<string, unknown> } | null)?.item;
    if (!item || typeof item.id !== 'string' || typeof item.symbol !== 'string') return;
    const id = item.id.toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(id) || seen.has(id)) return;
    seen.add(id);
    const rank = item.market_cap_rank;
    out.push({
      id,
      symbol: item.symbol.toUpperCase().slice(0, 20),
      name: typeof item.name === 'string' ? item.name.slice(0, 80) : item.symbol.toUpperCase(),
      rank: typeof rank === 'number' && Number.isFinite(rank) && rank > 0 ? rank : null,
      position: 0,
      order: typeof item.score === 'number' && Number.isFinite(item.score) ? item.score : i,
    });
  });
  return out
    .sort((a, b) => a.order - b.order)
    .map(({ order: _order, ...coin }, i) => ({ ...coin, position: i + 1 }));
}

export interface TrendingPayload {
  coins: TrendingCoin[];
  updatedAt: number;
  /** false when the upstream failed and this is the last good list (or nothing) */
  live: boolean;
}

export async function buildTrending(now = Date.now()): Promise<TrendingPayload> {
  if (memory && now - memory.at < FRESH_MS) return { coins: memory.coins, updatedAt: memory.at, live: true };
  try {
    const coins = normalizeTrending(await fetchJson(TRENDING_URL, undefined, TIMEOUT_MS));
    memory = { at: now, coins };
    return { coins, updatedAt: now, live: true };
  } catch {
    if (memory && now - memory.at < STALE_MS) return { coins: memory.coins, updatedAt: memory.at, live: false };
    return { coins: [], updatedAt: now, live: false };
  }
}

interface ApiResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
}

export default async function handler(_req: unknown, res: ApiResponse) {
  const payload = await buildTrending();
  res.setHeader('Access-Control-Allow-Origin', '*');
  // a failed attempt is retried soon instead of sitting on the CDN for ten minutes
  res.setHeader(
    'Cache-Control',
    payload.live ? 'public, s-maxage=600, stale-while-revalidate=1200' : 'public, s-maxage=60, stale-while-revalidate=120',
  );
  res.status(200).json(payload);
}
