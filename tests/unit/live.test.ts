import { describe, expect, it, vi } from 'vitest';
import { FIREWORKS_PAUSE_MS, nextMove, applyLive, LiveStore, MoveDetector } from '../../src/lib/live';
import { nextAirView } from '../../src/hooks/useAir';
import { sanitizePrefs, DEFAULT_PREFS } from '../../src/lib/prefs';
import { changeColor, setPalette, PALETTES } from '../../src/canvas/colors';
import { isDarkPixels } from '../../src/canvas/imageCache';
import { planShow } from '../../src/fx/fireworks';
import { makeCoin } from '../helpers';

const S = 1000;

describe('live prices', () => {
  it('a newer price moves every period and the market cap; missing periods stay missing', () => {
    const c = applyLive(makeCoin({ symbol: 'A', price: 100, marketCap: 1000, change: { '24h': 10, '15m': null } }), 110);
    expect(c.price).toBe(110);
    expect(c.marketCap).toBeCloseTo(1100);
    expect(c.change['24h']).toBeCloseTo(21);
    expect(c.change['1h']).toBeCloseTo(10);
    expect(c.change['15m']).toBeNull();
  });

  it('nothing new → the very same object', () => {
    const c = makeCoin({ symbol: 'A', price: 100 });
    expect(applyLive(c, undefined)).toBe(c);
    expect(applyLive(c, 100)).toBe(c);
  });

  it('another coin with the same ticker is ignored; a matched one may run away from the snapshot', () => {
    const store = new LiveStore({});
    store.setCoins([makeCoin({ symbol: 'LIT', price: 1 }), makeCoin({ symbol: 'SOL', price: 60 }), makeCoin({ symbol: 'USDC', price: 1, isStable: true })]);
    store.ingest('LITUSDT', 0.295, 0);
    store.ingest('USDCUSDT', 1, 0);
    store.ingest('SOLBTC', 60, 0);
    expect(store.prices.size).toBe(0);
    store.ingest('SOLUSDT', 60.5, 0);
    store.ingest('SOLUSDT', 66, 1 * S);
    expect(store.prices.get('sol')).toBe(66);
  });

  it('USDT quotes become dollars', () => {
    const store = new LiveStore({});
    store.setCoins([makeCoin({ symbol: 'USDT', price: 0.99, isStable: true }), makeCoin({ symbol: 'SOL', price: 60 })]);
    store.ingest('SOLUSDT', 60, 0);
    expect(store.prices.get('sol')).toBeCloseTo(59.4);
  });

  it('glimmers on noticeable steps, not on every tick', () => {
    const onTick = vi.fn();
    const store = new LiveStore({ onTick });
    store.setCoins([makeCoin({ symbol: 'SOL', price: 100 })]);
    store.ingest('SOLUSDT', 100, 0);
    store.ingest('SOLUSDT', 100.01, 5 * S);
    expect(onTick).not.toHaveBeenCalled();
    store.ingest('SOLUSDT', 100.2, 6 * S);
    store.ingest('SOLUSDT', 100.4, 7 * S);
    expect(onTick.mock.calls).toEqual([['sol', 1]]);
    store.ingest('SOLUSDT', 99, 11 * S);
    expect(onTick).toHaveBeenLastCalledWith('sol', -1);
  });
});

describe('sharp moves', () => {
  const feed = (points: [number, number][]) => {
    const d = new MoveDetector();
    return points.map(([t, p]) => d.push('x', p, t * S)).filter((v) => v !== null);
  };

  it('the threshold is 2%', () => {
    expect(feed([[0, 100], [60, 101.9], [61, 101.9]])).toEqual([]);
    expect(feed([[0, 100], [60, 102.1], [61, 102.1]])[0]).toBeCloseTo(2.1);
  });

  it('a jump within five minutes, confirmed by the next price', () => {
    const [pct, ...rest] = feed([[0, 100], [60, 101], [120, 103.2], [121, 103.3], [130, 104]]);
    expect(pct).toBeCloseTo(3.3);
    expect(rest).toEqual([]);
  });

  it('a fall counts too', () => {
    expect(feed([[0, 100], [60, 96], [61, 96]])[0]).toBeCloseTo(-4);
  });

  it('the same move spread over a longer time, or one odd trade, does not', () => {
    expect(feed([[0, 100], [200, 101], [400, 102], [600, 103], [800, 104], [801, 104]])).toEqual([]);
    expect(feed([[0, 100], [10, 105], [11, 100], [20, 100]])).toEqual([]);
  });

  it('one coin does not fire again and again', () => {
    expect(feed([[0, 100], [10, 104], [11, 104], [60, 108], [61, 109], [120, 114], [121, 114]])).toHaveLength(1);
  });
});

describe('queue of shows', () => {
  const m = (id: string, pct: number, at = 0) => ({ id, pct, at });

  it('the biggest goes first, the others keep waiting', () => {
    const { move, rest } = nextMove([m('a', 2), m('b', 5), m('c', -3)], 1 * S, 0);
    expect(move?.id).toBe('b');
    expect(rest.map((x) => x.id)).toEqual(['a', 'c']);
  });

  it('during the pause a rise waits, a fall does not', () => {
    const { move, rest } = nextMove([m('a', 9), m('c', -3)], 1 * S, 60 * S);
    expect(move?.id).toBe('c');
    expect(nextMove(rest, 59 * S, 60 * S)).toEqual({ move: null, rest: [m('a', 9)] });
    expect(nextMove(rest, 60 * S, 60 * S).move?.id).toBe('a');
  });

  it('old news is dropped', () => {
    expect(nextMove([m('a', 9), m('c', -3)], FIREWORKS_PAUSE_MS + 15 * S, 0)).toEqual({ move: null, rest: [] });
  });
});

describe('fireworks plan', () => {
  it('grows with the move and stays inside the show', () => {
    const small = planShow(3);
    const big = planShow(12);
    expect(big.shots.length).toBeGreaterThan(small.shots.length);
    for (const s of [...small.shots, ...big.shots]) {
      expect(s.burst).toBeGreaterThan(s.launch);
      expect(s.burst).toBeLessThan(small.duration - 1500);
      expect(s.tx > 0 && s.tx < 1 && s.ty > 0 && s.ty < 0.6).toBe(true);
    }
  });
});

describe('on air', () => {
  const tabs = ['a', 'b'];
  it('filter and period take turns, near-empty filters are skipped', () => {
    const count = (p: string) => (p === 'hot' ? 2 : 50);
    let v = nextAirView({ preset: 'top100', tab: 'a' }, 0, tabs, count);
    expect(v).toEqual({ preset: 'gainers', tab: 'a' });
    v = nextAirView(v, 1, tabs, count);
    expect(v).toEqual({ preset: 'gainers', tab: 'b' });
  });
  it('with nothing else to show it stays on «All»', () => {
    expect(nextAirView({ preset: 'top100', tab: 'a' }, 0, tabs, () => 0).preset).toBe('top100');
  });
});

describe('look', () => {
  it('palettes recolour rise and fall', () => {
    setPalette('blue');
    expect(changeColor(100, '24h')).toEqual([...PALETTES.blue.up]);
    expect(changeColor(-100, '24h')).toEqual([...PALETTES.blue.down]);
    setPalette('classic');
    expect(changeColor(100, '24h')).toEqual([0, 235, 0]);
  });

  it('stored preferences are repaired', () => {
    expect(sanitizePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(sanitizePrefs({ palette: 'nope', sound: false, live: 'x' })).toEqual({ ...DEFAULT_PREFS, sound: false });
  });

  it('a black logo needs a light disc, a coloured one or white-on-black does not', () => {
    const px = (list: number[][]) => list.flat();
    const black = [10, 10, 10, 255];
    const clear = [0, 0, 0, 0];
    expect(isDarkPixels(px([black, black, clear, clear]))).toBe(true);
    expect(isDarkPixels(px([black, black, black, [255, 255, 255, 255]]))).toBe(false);
    expect(isDarkPixels(px([[247, 147, 26, 255], clear]))).toBe(false);
  });
});
