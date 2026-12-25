import type { Coin, SizeMetric, Timeframe } from '../types/market';
import { volRatio } from '../lib/metrics';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Bubble *area* is proportional to this weight (compressed so BTC doesn't eat the screen). */
export function sizeWeight(coin: Coin, metric: SizeMetric, tf: Timeframe): number {
  switch (metric) {
    case 'marketCap':
      return Math.sqrt(Math.max(coin.marketCap, 1));
    case 'volume':
      return Math.sqrt(Math.max(coin.volume24h, 1));
    case 'change':
      return Math.pow(Math.abs(coin.change[tf] ?? 0) + 0.35, 1.1);
    case 'turnover':
      // Vol/MCap: anomalous trading activity gets the big bubbles
      return Math.sqrt(coin.marketCap > 0 ? coin.volume24h / coin.marketCap : 0) + 0.04;
    case 'rank':
      return 1 / Math.pow(Math.max(1, coin.rank), 0.75);
  }
}

/** Radii such that circles cover roughly `fill` of the given area; `cap` scales the largest radius allowed. */
export function computeRadii(weights: number[], width: number, height: number, fill: number, cap = 1): number[] {
  const n = weights.length;
  if (!n || width <= 0 || height <= 0) return weights.map(() => 0);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const target = width * height * fill;
  const minSide = Math.min(width, height);
  const maxR = minSide * (n < 8 ? 0.3 : n < 25 ? 0.24 : 0.19) * cap;
  const minR = minSide < 500 ? 10 : Math.max(6, minSide * 0.013);
  let s = Math.sqrt(target / (Math.PI * total));
  // compensate the area lost/gained by clamping
  for (let k = 0; k < 4; k++) {
    let used = 0;
    for (const w of weights) {
      const r = clamp(Math.sqrt(w) * s, minR, maxR);
      used += Math.PI * r * r;
    }
    s *= clamp(Math.sqrt(target / used), 0.6, 1.6);
  }
  return weights.map((w) => clamp(Math.sqrt(w) * s, minR, maxR));
}

// ---------------------------------------------------------------------------
// quadrant matrix scales

export interface QuadrantScale {
  /** |%| mapped to the plot edge (symmetric log scale) */
  maxAbs: number;
  yMinLog: number;
  yMaxLog: number;
  /** Vol/MCap ratio splitting the quadrants */
  midRatio: number;
}

function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  return sorted[clamp(Math.floor(sorted.length * p), 0, sorted.length - 1)];
}

export function buildQuadrantScale(coins: Coin[], tf: Timeframe): QuadrantScale {
  const abs = coins.map((c) => Math.abs(c.change[tf] ?? 0)).sort((a, b) => a - b);
  const maxAbs = Math.max(1, percentile(abs, 0.96) * 1.1);
  const logs = coins
    .map(volRatio)
    .filter((r) => r > 0)
    .map(Math.log10)
    .sort((a, b) => a - b);
  const midRatio = 0.1;
  let yMin = logs.length ? percentile(logs, 0.02) - 0.15 : -2.5;
  let yMax = logs.length ? percentile(logs, 0.98) + 0.15 : 0;
  yMin = clamp(Math.min(yMin, Math.log10(midRatio) - 0.6), -3.5, -1.2);
  yMax = clamp(Math.max(yMax, Math.log10(0.25) + 0.25), -0.3, 0.8);
  return { maxAbs, yMinLog: yMin, yMaxLog: yMax, midRatio };
}

export function xForChange(change: number, s: QuadrantScale, rect: Rect): number {
  const xn = Math.sign(change) * Math.min(1, Math.log1p(Math.abs(change)) / Math.log1p(s.maxAbs));
  return rect.x + rect.w / 2 + (xn * rect.w) / 2;
}

export function yForRatio(ratio: number, s: QuadrantScale, rect: Rect): number {
  const ly = ratio > 0 ? Math.log10(ratio) : s.yMinLog;
  const yn = clamp((ly - s.yMinLog) / (s.yMaxLog - s.yMinLog), 0, 1);
  return rect.y + rect.h - yn * rect.h;
}

export function quadrantXY(coin: Coin, tf: Timeframe, s: QuadrantScale, rect: Rect): { x: number; y: number } {
  return { x: xForChange(coin.change[tf] ?? 0, s, rect), y: yForRatio(volRatio(coin), s, rect) };
}

// ---------------------------------------------------------------------------
// static packing (used by the snapshot renderer)

export interface PackNode {
  x: number;
  y: number;
  r: number;
}

/** Simple gravity + collision relaxation inside a rectangle. Mutates nodes. */
export function relaxPacking(nodes: PackNode[], rect: Rect, iterations: number): void {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const aspect = rect.h / rect.w;
  // weaker pull along the long side so the cluster takes the shape of the frame
  const kx = 0.02 * Math.min(1, Math.pow(aspect, 1.6));
  const ky = 0.02 * Math.min(1, Math.pow(1 / aspect, 1.6));
  for (let it = 0; it < iterations; it++) {
    const g = 1 - it / iterations;
    for (const n of nodes) {
      n.x += (cx - n.x) * kx * g;
      n.y += (cy - n.y) * ky * g;
    }
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const min = a.r + b.r + 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.01;
        const push = (min - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        const ma = (b.r * b.r) / (a.r * a.r + b.r * b.r);
        a.x -= nx * push * ma * 2;
        a.y -= ny * push * ma * 2;
        b.x += nx * push * (1 - ma) * 2;
        b.y += ny * push * (1 - ma) * 2;
      }
    }
    for (const n of nodes) {
      n.x = clamp(n.x, rect.x + n.r, rect.x + rect.w - n.r);
      n.y = clamp(n.y, rect.y + n.r, rect.y + rect.h - n.r);
    }
  }
}
