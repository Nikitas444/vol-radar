import { describe, expect, it, vi } from 'vitest';
import { cgRow, stubFetch } from '../helpers';

async function load() {
  vi.resetModules();
  return { search: await import('../../api/search'), chart: await import('../../api/chart') };
}

describe('search index', () => {
  it('merges the four top-250 pages without history and survives one failing page', async () => {
    const { search } = await load();
    vi.stubGlobal(
      'fetch',
      stubFetch([
        [/page=3&/, { status: 429 }],
        [/coins\/markets/, (u) => {
          const page = Number(new URL(u).searchParams.get('page'));
          return Array.from({ length: 3 }, (_, i) => cgRow(`p${page}c${i}`, `P${page}C${i}`, 1, (page - 1) * 250 + i + 1));
        }],
        [/coinpaprika/, () => []],
      ]).fn,
    );
    const coins = await search.buildIndex();
    expect(coins).toHaveLength(9);
    expect(coins.every((c) => c.sparkline.length === 0)).toBe(true);
    expect(coins.map((c) => c.rank)).toContain(751);
  });

  it('throws when the whole index is unavailable', async () => {
    const { search } = await load();
    vi.stubGlobal('fetch', stubFetch([]).fn);
    await expect(search.buildIndex()).rejects.toThrow();
  });

  it('market-wide search keeps CoinGecko relevance order and skips unranked coins', async () => {
    const { search } = await load();
    vi.stubGlobal(
      'fetch',
      stubFetch([
        [/\/search\?/, () => ({ coins: [{ id: 'aptos', market_cap_rank: 115 }, { id: 'unranked', market_cap_rank: null }, { id: 'apecoin', market_cap_rank: 180 }] })],
        [/coins\/markets/, () => [cgRow('apecoin', 'ape', 1, 180), cgRow('aptos', 'apt', 0.35, 115)]],
        [/coinpaprika/, () => []],
      ]).fn,
    );
    const found = await search.searchMarket('ap');
    expect(found.map((c) => c.id)).toEqual(['aptos', 'apecoin']);
  });
});

describe('chart', () => {
  it('validates id and days', async () => {
    const { chart } = await load();
    expect(chart.parseChartQuery({ id: 'Aptos', days: '365' })).toEqual({ id: 'aptos', days: 365 });
    expect(chart.parseChartQuery({ id: '../x', days: '2' })).toEqual({ id: null, days: 7 });
  });

  it('thins long histories to at most 240 points, keeping both ends', async () => {
    const { chart } = await load();
    const prices = Array.from({ length: 1000 }, (_, i) => [i, i + 1]);
    vi.stubGlobal('fetch', stubFetch([[/market_chart/, () => ({ prices: [...prices, [1001, 'bad']] })]]).fn);
    const out = await chart.buildChart('bitcoin', 365);
    expect(out).toHaveLength(240);
    expect(out[0]).toEqual([0, 1]);
    expect(out.at(-1)?.[1]).toBeGreaterThan(990);
    expect(out.every(([, p]) => typeof p === 'number')).toBe(true);
  });
});
