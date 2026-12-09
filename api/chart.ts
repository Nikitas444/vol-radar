/**
 * GET /api/chart?id=aptos&days=1|7|30|365 — price history for the coin panel.
 *
 * Proxies CoinGecko /coins/{id}/market_chart, thins it to ≤ 240 points and caches it on the CDN
 * (5 min for 1d/7d, 1 h for 30d/365d) so popular coins cost the free upstream almost nothing.
 */
import { fetchJsonCached } from './markets.js';

export const CHART_DAYS = [1, 7, 30, 365] as const;
const MAX_POINTS = 240;

export async function buildChart(id: string, days: number): Promise<[number, number][]> {
  const raw = (await fetchJsonCached(
    `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}`,
    days <= 7 ? 240_000 : 1_800_000,
  )) as { prices?: unknown };
  const prices = Array.isArray(raw.prices)
    ? raw.prices.filter(
        (p): p is [number, number] =>
          Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' && Number.isFinite(p[1]),
      )
    : [];
  if (prices.length <= MAX_POINTS) return prices;
  const step = (prices.length - 1) / (MAX_POINTS - 1);
  const out: [number, number][] = [];
  for (let i = 0; i < MAX_POINTS; i++) out.push(prices[Math.round(i * step)]);
  return out;
}

export function parseChartQuery(q: Record<string, string | string[] | undefined> | undefined) {
  const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);
  const id = String(one(q?.id) ?? '').toLowerCase();
  const days = Number(one(q?.days));
  return {
    id: /^[a-z0-9][a-z0-9-]{0,80}$/.test(id) ? id : null,
    days: (CHART_DAYS as readonly number[]).includes(days) ? days : 7,
  };
}

interface ApiRequest {
  query?: Record<string, string | string[] | undefined>;
}
interface ApiResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const { id, days } = parseChartQuery(req.query);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!id) {
    res.status(400).json({ error: 'Bad id' });
    return;
  }
  try {
    const prices = await buildChart(id, days);
    res.setHeader(
      'Cache-Control',
      days <= 7 ? 'public, s-maxage=300, stale-while-revalidate=900' : 'public, s-maxage=3600, stale-while-revalidate=7200',
    );
    res.status(200).json({ id, days, prices });
  } catch (err) {
    res.setHeader('Cache-Control', 'public, s-maxage=20');
    res.status(502).json({ error: err instanceof Error ? err.message : 'Upstream error' });
  }
}
