import type { Timeframe } from '../types/market';

export type RGB = readonly [number, number, number];

// cryptobubbles.net-like: vivid green / red rims, dim grey for ~0%
const NEUTRAL: RGB = [88, 88, 88];
// sampled from cryptobubbles.net: rims ≈ rgb(3,220,3) / rgb(209,3,3) after anti-aliasing
const UP: RGB = [0, 235, 0];
const DOWN: RGB = [230, 0, 0];
/** "hot" anomaly glow — gold, distinct from the green/red price colours */
export const NEON: RGB = [245, 197, 66];
export const HIGHLIGHT: RGB = [250, 204, 21];

/** % change that maps to full colour saturation, per timeframe */
export const TF_SCALE: Record<Timeframe, number> = {
  '15m': 0.6,
  '30m': 0.9,
  '1h': 1.5,
  '6h': 3,
  '12h': 4,
  '24h': 5,
  '7d': 12,
  '14d': 18,
  '30d': 25,
  '1y': 80,
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function changeColor(change: number | null, tf: Timeframe): RGB {
  const t = clamp((change ?? 0) / TF_SCALE[tf], -1, 1);
  // saturate quickly like cryptobubbles.net: a 1–2% move already reads clearly green / red
  const s = Math.pow(Math.abs(t), 0.45);
  return mix(NEUTRAL, t >= 0 ? UP : DOWN, s);
}

const TURNOVER: RGB = [255, 176, 32];

/** turnover colouring: dim grey for quiet coins → amber for anomalous Vol/MCap (≥ 50%) */
export function turnoverColor(ratio: number): RGB {
  return mix(NEUTRAL, TURNOVER, Math.pow(clamp(ratio / 0.5, 0, 1), 0.6));
}

export const NEUTRAL_RGB: RGB = [120, 120, 120];

export const rgba = (c: RGB, a: number): string =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

export function hashColor(s: string): RGB {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  // HSL(hue, 55%, 45%) → RGB
  const l = 0.45;
  const sat = 0.55;
  const k = (n: number) => (n + hue / 30) % 12;
  const a = sat * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
