import { describe, expect, it } from 'vitest';
import { applyPreset } from '../../src/lib/presets';
import { QUANTUM, QUANTUM_CHECKED, quantumEta, quantumInfo } from '../../src/lib/quantum';
import { bubbleColor } from '../../src/canvas/drawBubble';
import { makeCoin } from '../helpers';

const coin = (symbol: string, geckoId: string | undefined, rank: number) => makeCoin({ symbol, id: geckoId ?? symbol, geckoId, rank, change: { '24h': 20 } });

describe('quantum list', () => {
  it('every entry has an https source, tickers do not repeat, the check date is real', () => {
    const list = Object.values(QUANTUM);
    for (const q of list) expect(q.source, q.symbol).toMatch(/^https:\/\//);
    expect(new Set(list.map((q) => q.symbol)).size).toBe(list.length);
    expect(Number.isNaN(Date.parse(QUANTUM_CHECKED))).toBe(false);
    // a target for mainnet makes no sense for a coin that is there
    expect(list.filter((q) => q.stage === 'live' && q.eta)).toEqual([]);
  });

  it('matched by CoinGecko id; by ticker only without one', () => {
    expect(quantumInfo(coin('APT', 'aptos', 1))?.stage).toBe('live');
    expect(quantumInfo(coin('DASH', 'dash', 1))?.stage).toBe('testing');
    expect(quantumInfo(coin('SUI', 'some-other-sui', 1))).toBeNull();
    expect(quantumInfo(coin('SUI', undefined, 1))?.stage).toBe('live');
    expect(quantumInfo(coin('BTC', 'bitcoin', 1))).toBeNull();
  });

  it('the filter shows ready coins first, then those testing', () => {
    const coins = [coin('BTC', 'bitcoin', 1), coin('ETH', 'ethereum', 2), coin('DASH', 'dash', 102), coin('ZEC', 'zcash', 11), coin('APT', 'aptos', 117)];
    const ctx = { tf: '24h' as const, watchlist: new Set<string>(), hideStables: true };
    expect(applyPreset(coins, 'quantum', ctx).map((c) => c.symbol)).toEqual(['ZEC', 'APT', 'ETH', 'DASH']);
  });

  it('a planned quarter disappears once it is over', () => {
    const dash = QUANTUM.dash;
    expect(quantumEta(dash, Date.UTC(2027, 2, 31))).toBe('Q1 2027');
    expect(quantumEta(dash, Date.UTC(2027, 3, 1))).toBeNull();
    expect(quantumEta(QUANTUM.aptos)).toBeNull();
  });

  it('testing coins are grey whatever the price does', () => {
    const c = coin('DASH', 'dash', 1);
    const [r, g, b] = bubbleColor(c, 20, { tf: '24h', color: 'change', muted: 'Testing' });
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(20);
    expect(bubbleColor(c, 20, { tf: '24h', color: 'change' })[1]).toBeGreaterThan(150);
  });
});
