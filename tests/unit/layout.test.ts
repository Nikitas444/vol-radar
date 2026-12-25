import { describe, expect, it } from 'vitest';
import { buildQuadrantScale, computeRadii, sizeWeight, xForChange, yForRatio } from '../../src/canvas/layout';
import { makeCoin } from '../helpers';

const area = (rs: number[]) => rs.reduce((a, r) => a + Math.PI * r * r, 0);

describe('computeRadii', () => {
  it('fills roughly the requested share of the screen', () => {
    const w = 1200;
    const h = 700;
    const weights = Array.from({ length: 100 }, (_, i) => Math.sqrt(1e12 / (i + 1) ** 2));
    const rs = computeRadii(weights, w, h, 0.64);
    expect(area(rs) / (w * h)).toBeGreaterThan(0.5);
    expect(area(rs) / (w * h)).toBeLessThan(0.75);
  });

  it('keeps the giant from eating the screen and the dwarfs tappable', () => {
    const weights = [1e9, ...Array.from({ length: 99 }, () => 1)];
    const rs = computeRadii(weights, 390, 640, 0.64);
    expect(Math.max(...rs)).toBeLessThanOrEqual(390 * 0.19 + 1e-9);
    expect(Math.min(...rs)).toBeGreaterThanOrEqual(10);
  });

  it('a cap makes a short list smaller', () => {
    const w = [4, 3, 2, 1];
    const full = computeRadii(w, 1400, 640, 0.64);
    const roomy = computeRadii(w, 1400, 640, 0.42, 0.7);
    expect(Math.max(...roomy)).toBeCloseTo(Math.max(...full) * 0.7);
    roomy.forEach((r, i) => expect(r).toBeLessThan(full[i]));
  });

  it('handles empty, zero and degenerate input', () => {
    expect(computeRadii([], 100, 100, 0.6)).toEqual([]);
    expect(computeRadii([1, 2], 0, 100, 0.6)).toEqual([0, 0]);
    expect(computeRadii([0, 0, 0], 800, 600, 0.6).every((r) => Number.isFinite(r) && r > 0)).toBe(true);
  });
});

describe('sizeWeight', () => {
  it('is finite and positive for every metric, even with missing data', () => {
    const c = makeCoin({ symbol: 'X', marketCap: 0, volume24h: 0, rank: 0, change: { '24h': null } });
    for (const m of ['marketCap', 'volume', 'change', 'turnover', 'rank'] as const) {
      const w = sizeWeight(c, m, '24h');
      expect(Number.isFinite(w) && w > 0).toBe(true);
    }
  });

  it('turnover and rank sizes point the right way', () => {
    const quiet = makeCoin({ symbol: 'Q', marketCap: 1e9, volume24h: 1e7, rank: 50 });
    const hot = makeCoin({ symbol: 'H', marketCap: 1e9, volume24h: 9e8, rank: 5 });
    expect(sizeWeight(hot, 'turnover', '24h')).toBeGreaterThan(sizeWeight(quiet, 'turnover', '24h'));
    expect(sizeWeight(hot, 'rank', '24h')).toBeGreaterThan(sizeWeight(quiet, 'rank', '24h'));
  });
});

describe('matrix scales', () => {
  const rect = { x: 0, y: 0, w: 1000, h: 600 };
  const crowd = Array.from({ length: 60 }, (_, i) => makeCoin({ symbol: `C${i}`, change: { '24h': (i % 10) - 5 }, volume24h: 1e9 * 0.02 * (1 + (i % 5)) }));

  it('one +500% outlier does not squash everyone else into the centre', () => {
    const coins = [...crowd, makeCoin({ symbol: 'MOON', change: { '24h': 500 }, volume24h: 3e9 })];
    const s = buildQuadrantScale(coins, '24h');
    const x5 = xForChange(5, s, rect);
    expect(x5 - 500).toBeGreaterThan(100); // a 5% move still sits well away from the middle
    expect(xForChange(500, s, rect)).toBeLessThanOrEqual(1000); // the outlier is clamped to the edge
    expect(xForChange(-500, s, rect)).toBeGreaterThanOrEqual(0);
  });

  it('turnover axis clamps and survives zero / null data', () => {
    const s = buildQuadrantScale([...crowd, makeCoin({ symbol: 'Z', volume24h: 0, change: { '24h': null } })], '24h');
    expect(yForRatio(0, s, rect)).toBe(600);
    expect(yForRatio(1000, s, rect)).toBe(0);
    expect(Number.isFinite(xForChange(0, s, rect))).toBe(true);
    const empty = buildQuadrantScale([], '24h');
    expect(Number.isFinite(empty.maxAbs) && empty.yMaxLog > empty.yMinLog).toBe(true);
  });
});
