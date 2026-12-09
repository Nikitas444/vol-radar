import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubFetch } from '../helpers';

async function load() {
  vi.resetModules();
  return import('../../api/trending');
}

const item = (id: string, symbol: string, score: number, rank: number | null = 10) => ({
  item: { id, symbol, name: symbol.toUpperCase(), market_cap_rank: rank, score },
});
const TRENDING = /api\.coingecko\.com\/api\/v3\/search\/trending/;

afterEach(() => vi.useRealTimers());

describe('normalizeTrending', () => {
  it('orders by score, numbers positions from 1 and drops junk rows', async () => {
    const { normalizeTrending } = await load();
    const coins = normalizeTrending({
      coins: [item('pepe', 'pepe', 2, 30), item('bitcoin', 'btc', 0, 1), { item: { symbol: 'x' } }, null, item('../etc', 'bad', 1), item('newcoin', 'new', 1, null), item('bitcoin', 'btc', 5)],
    });
    expect(coins.map((c) => [c.id, c.symbol, c.position])).toEqual([['bitcoin', 'BTC', 1], ['newcoin', 'NEW', 2], ['pepe', 'PEPE', 3]]);
    expect(coins[1].rank).toBeNull();
  });

  it('rejects a payload without a list', async () => {
    const { normalizeTrending } = await load();
    expect(() => normalizeTrending({ status: { error_code: 429 } })).toThrow();
  });
});

describe('buildTrending', () => {
  it('asks CoinGecko once and reuses the list on a warm instance', async () => {
    const { buildTrending } = await load();
    const { fn, calls } = stubFetch([[TRENDING, () => ({ coins: [item('bitcoin', 'btc', 0)] })]]);
    vi.stubGlobal('fetch', fn);
    const first = await buildTrending();
    expect(first.live).toBe(true);
    expect(first.coins).toHaveLength(1);
    await buildTrending();
    expect(calls).toHaveLength(1);
  });

  it('never fails: an empty list when CoinGecko is down, the last good one when it had answered before', async () => {
    const { buildTrending } = await load();
    vi.useFakeTimers();
    vi.stubGlobal('fetch', stubFetch([[TRENDING, { status: 429 }]]).fn);
    expect(await buildTrending()).toMatchObject({ coins: [], live: false });

    vi.stubGlobal('fetch', stubFetch([[TRENDING, () => ({ coins: [item('pepe', 'pepe', 0)] })]]).fn);
    expect((await buildTrending()).coins).toHaveLength(1);

    vi.advanceTimersByTime(20 * 60_000); // the memory copy is no longer fresh
    vi.stubGlobal('fetch', stubFetch([[TRENDING, { status: 500 }]]).fn);
    const stale = await buildTrending();
    expect(stale.live).toBe(false);
    expect(stale.coins.map((c) => c.id)).toEqual(['pepe']);

    vi.advanceTimersByTime(7 * 3_600_000); // far too old to call "trending"
    expect((await buildTrending()).coins).toEqual([]);
  });

  it('gives up on a hanging upstream after 4 seconds', async () => {
    const { buildTrending } = await load();
    const seen: number[] = [];
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms: number) => {
      seen.push(ms);
      return AbortSignal.abort(new DOMException('timeout', 'TimeoutError'));
    });
    vi.stubGlobal('fetch', (_u: string, init?: RequestInit) => Promise.reject(init?.signal?.reason));
    expect(await buildTrending()).toMatchObject({ coins: [], live: false });
    expect(seen).toEqual([4000]);
  });

  it('the handler always answers 200 and caches a failure only briefly', async () => {
    const mod = await load();
    const run = async () => {
      const headers: Record<string, string> = {};
      let status = 0;
      let body: unknown;
      const res = { setHeader: (k: string, v: string) => (headers[k] = v), status: (c: number) => ((status = c), res), json: (b: unknown) => (body = b) };
      await mod.default({}, res);
      return { headers, status, body: body as { coins: unknown[] } };
    };
    vi.stubGlobal('fetch', stubFetch([[TRENDING, { status: 503 }]]).fn);
    const down = await run();
    expect(down.status).toBe(200);
    expect(down.body.coins).toEqual([]);
    expect(down.headers['Cache-Control']).toContain('s-maxage=60');
    vi.stubGlobal('fetch', stubFetch([[TRENDING, () => ({ coins: [item('bitcoin', 'btc', 0)] })]]).fn);
    const up = await run();
    expect(up.headers['Cache-Control']).toBe('public, s-maxage=600, stale-while-revalidate=1200');
  });
});
