import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cgRow, makeCoin, ppRow, stubFetch } from '../helpers';

type Markets = typeof import('../../api/markets');

/** fresh module per test: the API keeps warm-instance caches at module level */
async function load(): Promise<Markets> {
  vi.resetModules();
  return import('../../api/markets');
}

const CG = /api\.coingecko\.com\/api\/v3\/coins\/markets/;
const PAPRIKA = /api\.coinpaprika\.com\/v1\/tickers/;
const BINANCE_LIST = /binance\.vision\/api\/v3\/ticker\/price/;
const BINANCE_WINDOW = /binance\.vision\/api\/v3\/ticker\?/;

beforeEach(() => {
  delete process.env.COINGECKO_DEMO_KEY;
});

describe('query parsing', () => {
  it('parsePage accepts 1..3 and falls back to 1', async () => {
    const { parsePage } = await load();
    expect(parsePage('2')).toBe(2);
    expect(parsePage(['3'])).toBe(3);
    for (const bad of ['0', '4', '9', 'x', '', undefined, '1.5']) expect(parsePage(bad)).toBe(1);
  });

  it('parseIds lowercases, dedupes, sorts, drops unsafe ids and caps at 50', async () => {
    const { parseIds } = await load();
    expect(parseIds('Bitcoin, aptos ,bitcoin')).toEqual(['aptos', 'bitcoin']);
    expect(parseIds('ok,../etc,<x>,a b')).toEqual(['ok']);
    expect(parseIds(undefined)).toEqual([]);
    const many = Array.from({ length: 80 }, (_, i) => `c${i}`).join(',');
    expect(parseIds(many)).toHaveLength(50);
  });
});

describe('normalizeCoinGecko', () => {
  it('maps every period CoinGecko has and leaves short periods empty', async () => {
    const { normalizeCoinGecko } = await load();
    const [c] = normalizeCoinGecko([cgRow('bitcoin', 'btc', 50_000, 1)], 1);
    expect(c.symbol).toBe('BTC');
    expect(c.change['24h']).toBe(5);
    expect(c.change['14d']).toBe(12);
    expect(c.change['1y']).toBe(50);
    for (const tf of ['15m', '30m', '6h', '12h'] as const) expect(c.change[tf]).toBeNull();
    expect(c.sparklineSynthetic).toBe(false);
    expect(c.sparkline.length).toBeLessThanOrEqual(84);
  });

  it('skips rows without id, price or market cap, and survives junk values', async () => {
    const { normalizeCoinGecko } = await load();
    const rows = [
      cgRow('ok', 'ok', 1, 1),
      { ...cgRow('noprice', 'np', 1, 2), current_price: null },
      { ...cgRow('nomcap', 'nm', 1, 3), market_cap: 0 },
      { symbol: 'x', current_price: 1, market_cap: 1 },
      { ...cgRow('nan', 'nan', 2, 4), total_volume: 'NaN', price_change_percentage_24h_in_currency: NaN, image: 'javascript:alert(1)' },
    ];
    const coins = normalizeCoinGecko(rows, 1);
    expect(coins.map((c) => c.id)).toEqual(['ok', 'nan']);
    const nan = coins[1];
    expect(nan.volume24h).toBe(0);
    expect(nan.change['24h']).toBeNull();
    expect(nan.image).toBeNull();
  });

  it('synthesises a sparkline when history is missing and ranks by page when rank is missing', async () => {
    const { normalizeCoinGecko } = await load();
    const [c] = normalizeCoinGecko([{ ...cgRow('x', 'x', 2, 1), sparkline_in_7d: null, market_cap_rank: null }], 3);
    expect(c.sparklineSynthetic).toBe(true);
    expect(c.sparkline.length).toBeGreaterThan(10);
    expect(c.sparkline.every((v) => Number.isFinite(v) && v > 0)).toBe(true);
    expect(c.rank).toBe(201);
  });

  it('treats known and price-pegged coins as stables', async () => {
    const { normalizeCoinGecko } = await load();
    const flat = {
      price_change_percentage_1h_in_currency: 0.01,
      price_change_percentage_24h_in_currency: 0.02,
      price_change_percentage_7d_in_currency: 0.1,
      price_change_percentage_30d_in_currency: 0.2,
    };
    const coins = normalizeCoinGecko([cgRow('tether', 'usdt', 1, 3), cgRow('tbill', 'tbill', 1.05, 90, flat), cgRow('eth', 'eth', 3000, 2)], 1);
    expect(coins.map((c) => c.isStable)).toEqual([true, true, false]);
  });

  it('gold tokens and tokenized credit are hidden together with the stablecoins', async () => {
    const { normalizeCoinGecko } = await load();
    const coins = normalizeCoinGecko([cgRow('figure-heloc', 'figr_heloc', 1.05, 9), cgRow('tether-gold', 'xaut', 4400, 30), cgRow('pax-gold', 'paxg', 4400, 40), cgRow('sol', 'sol', 100, 5)], 1);
    expect(coins.filter((c) => !c.isStable).map((c) => c.symbol)).toEqual(['SOL']);
  });

  it('rejects a non-array payload', async () => {
    const { normalizeCoinGecko } = await load();
    expect(() => normalizeCoinGecko({ status: { error_code: 429 } }, 1)).toThrow();
  });
});

describe('normalizePaprika', () => {
  it('returns only the requested rank page with all of its periods', async () => {
    const { normalizePaprika } = await load();
    const raw = Array.from({ length: 250 }, (_, i) => ppRow(`c${i + 1}`, `C${i + 1}`, 1 + i, i + 1));
    const page2 = normalizePaprika(raw, 2);
    expect(page2[0].rank).toBe(101);
    expect(page2.at(-1)?.rank).toBe(200);
    expect(page2[0].change['15m']).toBe(0.5);
    expect(page2[0].change['14d']).toBeNull();
    expect(page2[0].geckoId).toBeNull();
  });
});

describe('enrichShort (15m / 30m / 6h / 12h)', () => {
  it('matches CoinPaprika by ticker and price, never by ticker alone', async () => {
    const { enrichShort } = await load();
    const { fn } = stubFetch([
      [PAPRIKA, () => [ppRow('abc-real', 'ABC', 10, 50, 1.5), ppRow('abc-fake', 'ABC', 0.002, 900, -9)]],
      [BINANCE_LIST, () => []],
    ]);
    vi.stubGlobal('fetch', fn);
    const real = makeCoin({ symbol: 'ABC', price: 10.1, rank: 48, change: { '15m': null, '30m': null, '6h': null, '12h': null } });
    const clone = makeCoin({ symbol: 'ABC', id: 'abc-clone', price: 55, rank: 300, change: { '15m': null, '30m': null, '6h': null, '12h': null } });
    await enrichShort([real, clone]);
    expect(real.change['15m']).toBe(1.5);
    expect(real.change['30m']).toBe(3);
    expect(real.change['6h']).toBe(3);
    // same ticker, price far off → must stay empty rather than borrow another coin's numbers
    expect(clone.change['15m']).toBeNull();
  });

  it('falls back to Binance when CoinPaprika is down, and ignores a mismatched Binance price', async () => {
    const { enrichShort } = await load();
    const { fn, calls } = stubFetch([
      [PAPRIKA, { status: 429 }],
      [BINANCE_LIST, () => [{ symbol: 'SOLUSDT' }, { symbol: 'FAKEUSDT' }]],
      [
        BINANCE_WINDOW,
        () => [
          { symbol: 'SOLUSDT', openPrice: '100', lastPrice: '102' },
          { symbol: 'FAKEUSDT', openPrice: '1', lastPrice: '1' },
        ],
      ],
    ]);
    vi.stubGlobal('fetch', fn);
    const empty = { '15m': null, '30m': null, '6h': null, '12h': null };
    const sol = makeCoin({ symbol: 'SOL', price: 102, change: empty });
    const fake = makeCoin({ symbol: 'FAKE', price: 40, change: { ...empty } });
    const stable = makeCoin({ symbol: 'USDT', isStable: true, change: { ...empty } });
    await enrichShort([sol, fake, stable]);
    expect(sol.change['15m']).toBeCloseTo(2);
    expect(sol.change['12h']).toBeCloseTo(2);
    expect(fake.change['15m']).toBeNull();
    expect(stable.change['15m']).toBeNull();
    // one request per window, stables never sent to Binance
    expect(calls.filter((u) => BINANCE_WINDOW.test(u))).toHaveLength(4);
    expect(calls.some((u) => decodeURIComponent(u).includes('USDTUSDT'))).toBe(false);
  });

  it('never throws when every source fails', async () => {
    const { enrichShort } = await load();
    vi.stubGlobal('fetch', stubFetch([]).fn);
    const c = makeCoin({ symbol: 'X', change: { '15m': null } });
    await expect(enrichShort([c])).resolves.toBeUndefined();
    expect(c.change['15m']).toBeNull();
  });

  it('does nothing (no network) when short periods are already filled', async () => {
    const { enrichShort } = await load();
    const { fn, calls } = stubFetch([]);
    vi.stubGlobal('fetch', fn);
    await enrichShort([makeCoin({ symbol: 'X' })]);
    expect(calls).toHaveLength(0);
  });
});

describe('buildMarketsPayload fallback chain', () => {
  const cgPage = () => Array.from({ length: 30 }, (_, i) => cgRow(`c${i}`, `C${i}`, 10 + i, i + 1));

  it('serves live CoinGecko data and reuses it from memory on a warm instance', async () => {
    const { buildMarketsPayload } = await load();
    const { fn, calls } = stubFetch([
      [CG, cgPage],
      [PAPRIKA, () => []],
      [BINANCE_LIST, () => []],
    ]);
    vi.stubGlobal('fetch', fn);
    const first = await buildMarketsPayload(1);
    expect(first.source).toBe('live');
    expect(first.provider).toBe('coingecko');
    const n = calls.length;
    const second = await buildMarketsPayload(1);
    expect(second.source).toBe('cached');
    expect(calls.length).toBe(n);
  });

  it('sends the demo key only to CoinGecko', async () => {
    process.env.COINGECKO_DEMO_KEY = 'test-key';
    const { buildMarketsPayload } = await load();
    const seen: Record<string, string | null> = {};
    const { fn } = stubFetch([
      [CG, cgPage],
      [PAPRIKA, () => []],
      [BINANCE_LIST, () => []],
    ]);
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      seen[new URL(url).host] = new Headers(init?.headers).get('x-cg-demo-api-key');
      return fn(url);
    });
    await buildMarketsPayload(1);
    expect(seen['api.coingecko.com']).toBe('test-key');
    expect(seen['api.coinpaprika.com']).toBeNull();
  });

  it('falls back to CoinPaprika on CoinGecko 429', async () => {
    const { buildMarketsPayload } = await load();
    const paprika = Array.from({ length: 120 }, (_, i) => ppRow(`p${i}`, `P${i}`, 5, i + 1));
    vi.stubGlobal('fetch', stubFetch([[CG, { status: 429 }], [PAPRIKA, () => paprika]]).fn);
    const p = await buildMarketsPayload(1);
    expect(p.source).toBe('fallback');
    expect(p.provider).toBe('coinpaprika');
    expect(p.coins).toHaveLength(100);
    expect(p.note).toMatch(/429/);
  });

  it('serves the last good CoinGecko snapshot when CoinGecko starts failing', async () => {
    const { buildMarketsPayload } = await load();
    vi.useFakeTimers();
    try {
      vi.stubGlobal('fetch', stubFetch([[CG, cgPage], [PAPRIKA, () => []], [BINANCE_LIST, () => []]]).fn);
      await buildMarketsPayload(1);
      vi.advanceTimersByTime(60_000); // past the 45 s "fresh" window
      vi.stubGlobal('fetch', stubFetch([[CG, { status: 429 }]]).fn);
      const p = await buildMarketsPayload(1);
      expect(p.source).toBe('cached');
      expect(p.provider).toBe('coingecko');
    } finally {
      vi.useRealTimers();
    }
  });

  it('ends with plausible mock data when every provider is down', async () => {
    const { buildMarketsPayload } = await load();
    vi.stubGlobal('fetch', stubFetch([]).fn);
    for (const page of [1, 2, 3]) {
      const p = await buildMarketsPayload(page);
      expect(p.source).toBe('mock');
      expect(p.coins.length).toBeGreaterThan(50);
      expect(p.coins[0].rank).toBe(page === 1 ? 1 : (page - 1) * 100 + 1);
      for (const c of p.coins) {
        expect(Number.isFinite(c.price) && c.price > 0).toBe(true);
        expect(Object.values(c.change).every((v) => v === null || Number.isFinite(v))).toBe(true);
      }
    }
  });
});

describe('computeSentiment', () => {
  it('ignores stables, weights by market cap and covers every period', async () => {
    const { computeSentiment } = await load();
    const coins = [
      makeCoin({ symbol: 'BIG', rank: 1, marketCap: 9e11, change: { '24h': 10, '7d': 10 } }),
      makeCoin({ symbol: 'SMALL', rank: 2, marketCap: 1e11, change: { '24h': -10, '7d': -10 } }),
      makeCoin({ symbol: 'USDT', rank: 3, marketCap: 5e12, isStable: true, change: { '24h': -50 } }),
    ];
    const s = computeSentiment(coins);
    expect(s.weightedChange['24h']).toBeCloseTo(8);
    expect(Object.keys(s.weightedChange)).toHaveLength(10);
    expect(s.breadth).toBe(50);
    expect(s.index).toBeGreaterThanOrEqual(0);
    expect(s.index).toBeLessThanOrEqual(100);
  });

  it('labels extremes and stays neutral without data', async () => {
    const { computeSentiment } = await load();
    const crash = computeSentiment([makeCoin({ symbol: 'A', change: { '24h': -30, '7d': -40 } })]);
    const moon = computeSentiment([makeCoin({ symbol: 'A', change: { '24h': 30, '7d': 40 } })]);
    expect(crash.label).toBe('Extreme Fear');
    expect(moon.label).toBe('Extreme Greed');
    expect(computeSentiment([]).label).toBe('Neutral');
  });
});
