import { describe, expect, it } from 'vitest';
import { applyPreset, PRESET_IDS } from '../../src/lib/presets';
import { sanitizeSettings } from '../../src/lib/settings';
import { buildTrendIndex, EMPTY_TRENDS, trendPosition } from '../../src/lib/trending';
import { makeCoin } from '../helpers';

const list = [
  { id: 'pepe', symbol: 'PEPE', name: 'Pepe', rank: 30, position: 1 },
  { id: 'far-coin', symbol: 'FAR', name: 'Far', rank: 700, position: 2 },
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', rank: 1, position: 3 },
];
const trends = buildTrendIndex(list);

describe('trending lookup', () => {
  it('matches by CoinGecko id, never by ticker when the coin has an id', () => {
    expect(trendPosition(makeCoin({ symbol: 'BTC', geckoId: 'bitcoin' }), trends)).toBe(3);
    // another coin that merely shares the ticker
    expect(trendPosition(makeCoin({ symbol: 'PEPE', geckoId: 'pepe-fork' }), trends)).toBeNull();
  });

  it('falls back to the ticker for coins of the backup provider (no CoinGecko id)', () => {
    expect(trendPosition(makeCoin({ symbol: 'PEPE', id: 'pepe-pepe', geckoId: null }), trends)).toBe(1);
    expect(trendPosition(makeCoin({ symbol: 'ETH', id: 'eth-ethereum', geckoId: null }), trends)).toBeNull();
  });

  it('an empty list matches nothing', () => {
    expect(buildTrendIndex([])).toBe(EMPTY_TRENDS);
    expect(trendPosition(makeCoin({ symbol: 'BTC', geckoId: 'bitcoin' }), EMPTY_TRENDS)).toBeNull();
  });
});

describe('trending preset', () => {
  const coins = [
    makeCoin({ symbol: 'BTC', geckoId: 'bitcoin', rank: 1 }),
    makeCoin({ symbol: 'ETH', geckoId: 'ethereum', rank: 2 }),
    makeCoin({ symbol: 'PEPE', geckoId: 'pepe', rank: 30 }),
    makeCoin({ symbol: 'USDX', geckoId: 'far-coin', rank: 700, isStable: true }),
  ];
  const ctx = (hideStables: boolean, t = trends) => ({ tf: '24h' as const, watchlist: new Set<string>(), hideStables, trends: t });

  it('keeps only trending coins, most searched first — not by market cap', () => {
    expect(applyPreset(coins, 'trending', ctx(false)).map((c) => c.symbol)).toEqual(['PEPE', 'USDX', 'BTC']);
  });

  it('respects «no stables» like the other filters', () => {
    expect(applyPreset(coins, 'trending', ctx(true)).map((c) => c.symbol)).toEqual(['PEPE', 'BTC']);
  });

  it('is empty, not broken, while the list is unavailable', () => {
    expect(applyPreset(coins, 'trending', ctx(false, EMPTY_TRENDS))).toEqual([]);
    expect(applyPreset(coins, 'trending', { tf: '24h', watchlist: new Set(), hideStables: false })).toEqual([]);
  });

  it('is a regular preset: listed and kept in saved settings', () => {
    expect(PRESET_IDS).toContain('trending');
    expect(sanitizeSettings({ preset: 'trending' }).preset).toBe('trending');
  });
});
