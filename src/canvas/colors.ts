import type { Timeframe } from '../types/market';

export type RGB = readonly [number, number, number];

// cryptobubbles.net-like: vivid green / red rims, dim grey for ~0%
const NEUTRAL: RGB = [88, 88, 88];
/**
 * Rise / fall colours. Classic is sampled from cryptobubbles.net: rims ≈ rgb(3,220,3) / rgb(209,3,3) after
 * anti-aliasing. The other two stay apart for people who confuse red and green. The interface follows
 * through `data-palette` on <html> (index.css); `chartUp` / `chartDown` are the lines on dark cards.
 */
export const PALETTES = {
  classic: { up: [0, 235, 0], down: [230, 0, 0], chartUp: '#22d36b', chartDown: '#ff4d4f' },
  blue: { up: [20, 140, 255], down: [255, 110, 0], chartUp: '#4aa8ff', chartDown: '#ff8a33' },
  teal: { up: [0, 225, 200], down: [235, 40, 150], chartUp: '#2fdcc6', chartDown: '#ff5fb0' },
} as const satisfies Record<string, { up: RGB; down: RGB; chartUp: string; chartDown: string }>;
export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];
export const isPalette = (v: unknown): v is PaletteId => typeof v === 'string' && v in PALETTES;

let palette: PaletteId = 'classic';
export const getPalette = () => PALETTES[palette];
export const getPaletteId = (): PaletteId => palette;
export function setPalette(id: PaletteId): void {
  palette = id;
  if (typeof document !== 'undefined') document.documentElement.dataset.palette = id;
}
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
  return mix(NEUTRAL, t >= 0 ? getPalette().up : getPalette().down, s);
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
