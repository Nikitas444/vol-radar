import type { ColorMode, Coin, ContentMetric, Timeframe } from '../types/market';
import { formatCompact, formatPct, formatPrice, formatRatio } from '../lib/format';
import { changeColor, hashColor, HIGHLIGHT, NEON, NEUTRAL_RGB, rgba, turnoverColor, type RGB } from './colors';
import { needsDisc } from './imageCache';
import { drawFestive, type Festive } from './festive';

const RTL_CHARS = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

/**
 * Canvases are never mirrored, but a phrase in Arabic (or Hebrew) needs a right-to-left base, or
 * «تغيّر السعر · 24H» falls apart into «24 · تغيّر السعرH». Positions stay physical: textAlign
 * left/right does not depend on the direction.
 */
export function fillTextAuto(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth?: number): void {
  const prev = ctx.direction;
  ctx.direction = RTL_CHARS.test(text) ? 'rtl' : 'ltr';
  if (maxWidth === undefined) ctx.fillText(text, x, y);
  else ctx.fillText(text, x, y, maxWidth);
  ctx.direction = prev;
}

export const CANVAS_FONT = '"Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

export type RingKind = 'none' | 'hover' | 'selected' | 'highlight';

/** the part of a bubble that stands still: colour, logo, text, badges */
export interface BubbleFace {
  x: number;
  y: number;
  r: number;
  coin: Coin;
  tf: Timeframe;
  content: ContentMetric;
  color: ColorMode;
  starred: boolean;
  /** in CoinGecko's trending searches: a small flame badge */
  trending?: boolean;
  img: HTMLImageElement | null;
  /** on-screen radius below which no text is drawn */
  minTextR: number;
  /** world units per screen pixel (1 / zoom): keeps hairlines and text thresholds in screen pixels */
  px?: number;
  /** «not there yet» («Quantum-ready» filter): grey with a dashed rim and this word under the number */
  muted?: string | null;
  /** New Year decoration */
  festive?: Festive | null;
}

export interface BubbleDraw extends BubbleFace {
  /** ms timestamp — drives pulse animations */
  time: number;
  phase: number;
  hot: boolean;
  alpha: number;
  ring: RingKind;
}

export function drawLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  symbol: string,
  cx: number,
  cy: number,
  rad: number,
  px = 1,
): void {
  if (img) {
    if (needsDisc(img)) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.08, 0, Math.PI * 2);
      ctx.fillStyle = '#e6e9ee';
      ctx.fill();
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, cx - rad, cy - rad, rad * 2, rad * 2);
    ctx.restore();
    return;
  }
  // fallback: coloured disc with ticker
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fillStyle = rgba(hashColor(symbol), 0.95);
  ctx.fill();
  const label = symbol.slice(0, rad / px > 14 ? 3 : 1);
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${Math.max(6 * px, (rad * 1.5) / Math.max(1.6, label.length))}px ${CANVAS_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + rad * 0.04);
}

export const hotPulse = (time: number, phase: number): number => 0.5 + 0.5 * Math.sin(time * 0.0035 + phase);

export function drawBubble(ctx: CanvasRenderingContext2D, b: BubbleDraw): void {
  const px = b.px ?? 1;
  if (b.r <= 0.5 * px || b.alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = b.alpha;
  if (b.hot) drawHotGlow(ctx, b.x, b.y, b.r, hotPulse(b.time, b.phase), px);
  drawRing(ctx, b.x, b.y, b.r, b.ring, b.time, px);
  drawBubbleFace(ctx, b);
  ctx.restore();
}

/** neon pulse for hot movers */
export function drawHotGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, pulse: number, px = 1): void {
  const spread = Math.max(6 * px, r * 0.22) * (0.75 + pulse * 0.55);
  const outer = r + spread;
  const g = ctx.createRadialGradient(x, y, r * 0.9, x, y, outer);
  g.addColorStop(0, rgba(NEON, 0.35 + 0.4 * pulse));
  g.addColorStop(0.45, rgba(NEON, 0.12 + 0.15 * pulse));
  g.addColorStop(1, rgba(NEON, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, outer, 0, Math.PI * 2);
  ctx.fill();
}

export function drawRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ring: RingKind, time: number, px = 1): void {
  if (ring === 'none') return;
  // hover / selected: a thin line of the same width on every bubble; search matches: a thicker pulsing one
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);
  const lw = ring === 'highlight' ? Math.max(1.5 * px, r * 0.05) * (1 + pulse * 0.6) : (ring === 'selected' ? 2 : 1.25) * px;
  ctx.beginPath();
  ctx.arc(x, y, r + lw * 0.5, 0, Math.PI * 2);
  ctx.lineWidth = lw;
  ctx.strokeStyle = ring === 'selected' ? '#ffffff' : ring === 'highlight' ? rgba(HIGHLIGHT, 0.95) : 'rgba(225,228,232,0.95)';
  ctx.stroke();
}

export function drawBubbleFace(ctx: CanvasRenderingContext2D, b: BubbleFace): void {
  const { x, y, r, coin } = b;
  const px = b.px ?? 1;
  const change = coin.change[b.tf];
  const col = bubbleColor(coin, change, b);

  // one smooth gradient, as on cryptobubbles.net: dark tint inside, the colour gathers over the outer
  // 20% of the radius and is full at the very edge. No outline and no outer halo: they read as a hard line
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(17,17,17,0.96)';
  ctx.fill();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, 0.05));
  g.addColorStop(0.8, rgba(col, 0.1));
  g.addColorStop(0.9, rgba(col, 0.4));
  g.addColorStop(1, rgba(col, 1));
  ctx.fillStyle = g;
  ctx.fill();

  if (b.muted) {
    ctx.save();
    ctx.setLineDash([Math.max(3 * px, r * 0.1), Math.max(3 * px, r * 0.075)]);
    ctx.lineWidth = Math.max(1.25 * px, r * 0.022);
    ctx.strokeStyle = 'rgba(205,211,220,0.75)';
    ctx.beginPath();
    ctx.arc(x, y, r - ctx.lineWidth, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (r / px >= b.minTextR) drawContent(ctx, b, change, px);
  if (b.festive) drawFestive(ctx, b.festive, x, y, r, !!b.muted);
}

const MUTED: RGB = [112, 118, 128];

export function bubbleColor(coin: Coin, change: number | null, b: { tf: Timeframe; color: ColorMode; muted?: string | null }): RGB {
  if (b.muted) return MUTED;
  if (b.color === 'neutral') return NEUTRAL_RGB;
  if (b.color === 'turnover') return turnoverColor(coin.marketCap > 0 ? coin.volume24h / coin.marketCap : 0);
  return changeColor(change, b.tf);
}

export function contentText(coin: Coin, change: number | null, content: ContentMetric): string {
  switch (content) {
    case 'change':
      return change === null ? '—' : formatPct(change);
    case 'price':
      return formatPrice(coin.price);
    case 'marketCap':
      return formatCompact(coin.marketCap);
    case 'volume':
      return formatCompact(coin.volume24h);
    case 'turnover':
      return formatRatio(coin.marketCap > 0 ? coin.volume24h / coin.marketCap : 0);
    case 'rank':
      return `#${coin.rank}`;
    case 'name':
      return coin.name.length > 14 ? `${coin.name.slice(0, 13)}…` : coin.name;
  }
}

function drawContent(ctx: CanvasRenderingContext2D, b: BubbleFace, change: number | null, px: number): void {
  const { x, y, r, coin } = b;
  /** radius as seen on screen: small coins get their logo and % once zoomed in */
  const sr = r / px;
  const sym = coin.symbol;
  const pct = contentText(coin, change, b.content);
  const symFs = Math.min(r * 0.42, (r * 1.5) / Math.max(2.2, sym.length * 0.64));
  const pctFs = Math.min(symFs * 0.74, r * 0.3);
  const withLogo = sr >= 26;
  const withPct = sr >= 15;
  const logoR = r * 0.23;
  const gap = r * 0.05;
  const withNote = !!b.muted && sr >= 30;
  const noteFs = r * 0.155;

  const blockH = (withLogo ? logoR * 2 + gap : 0) + symFs + (withPct ? pctFs + gap * 0.5 : 0) + (withNote ? noteFs + gap : 0);
  let cursor = y - blockH / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (withLogo) {
    // the festive layer and the text keep their strength, only the logo steps back
    if (b.muted) {
      ctx.save();
      ctx.globalAlpha *= 0.6;
    }
    drawLogo(ctx, b.img, sym, x, cursor + logoR, logoR, px);
    if (b.muted) ctx.restore();
    cursor += logoR * 2 + gap;
  }
  ctx.fillStyle = b.muted ? '#c9ced6' : '#ffffff';
  ctx.font = `500 ${symFs}px ${CANVAS_FONT}`;
  ctx.fillText(sym, x, cursor + symFs / 2);
  cursor += symFs + gap * 0.5;
  if (withPct) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `400 ${pctFs}px ${CANVAS_FONT}`;
    ctx.fillText(pct, x, cursor + pctFs / 2, r * 1.7);
    cursor += pctFs + gap;
  }
  if (withNote) {
    ctx.fillStyle = 'rgba(190,197,208,0.95)';
    ctx.font = `600 ${noteFs}px ${CANVAS_FONT}`;
    fillTextAuto(ctx, b.muted!, x, cursor + noteFs / 2, r * 1.35);
  }

  if (b.starred && sr >= 14) {
    const fs = Math.max(9 * px, r * 0.24);
    ctx.font = `700 ${fs}px ${CANVAS_FONT}`;
    ctx.fillStyle = '#facc15';
    ctx.fillText('★', x + r * 0.68, y - r * 0.68);
  }
  if (b.trending && sr >= 14) {
    // mirrors the star: top-left, so a starred trending coin shows both
    const fs = Math.max(9 * px, r * 0.22);
    ctx.font = `${fs}px ${CANVAS_FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('🔥', x - r * 0.68, y - r * 0.68);
  }
}
