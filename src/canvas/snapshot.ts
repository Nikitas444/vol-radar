import type { Coin, Sentiment, ColorMode, ContentMetric, SizeMetric, Timeframe } from '../types/market';
import { TF_LABEL } from '../lib/constants';
import { getLocale, t } from '../i18n';
import { formatPct, formatPrice } from '../lib/format';
import { isHot } from '../lib/metrics';
import { changeColor, NEON, rgba } from './colors';
import { CANVAS_FONT, drawBubble, drawLogo, fillTextAuto } from './drawBubble';
import { images } from './imageCache';
import { computeRadii, relaxPacking, sizeWeight, type PackNode, type Rect } from './layout';
import type { SnapshotItem } from './engine';
import { FESTIVE_MIN_R, festiveKind, hatWearers, isFestiveSeason } from './festive';

export type SnapshotFormat = 'x' | 'story';

export const SNAPSHOT_SIZES: Record<SnapshotFormat, { w: number; h: number }> = {
  x: { w: 1200, h: 675 },
  story: { w: 1080, h: 1920 },
};

export interface SnapshotInput {
  format: SnapshotFormat;
  items: SnapshotItem[];
  tf: Timeframe;
  metric: SizeMetric;
  content: ContentMetric;
  color: ColorMode;
  sentiment: Sentiment | null;
  presetLabel: string;
  /** ids of coins in the trending searches (flame badge) */
  trending?: ReadonlySet<string>;
  /** coins shown as «not there yet» and the word for it */
  muted?: { ids: ReadonlySet<string>; label: string } | null;
  updatedAt: number;
  watermark: string;
}

export async function renderSnapshot(input: SnapshotInput): Promise<Blob> {
  try {
    return await render(input, true);
  } catch (err) {
    // A logo host without CORS would taint the canvas — retry with ticker circles only.
    if (err instanceof DOMException && err.name === 'SecurityError') return render(input, false);
    throw err;
  }
}

async function render(input: SnapshotInput, withImages: boolean): Promise<Blob> {
  const { format, tf } = input;
  const { w, h } = SNAPSHOT_SIZES[format];
  const story = format === 'story';
  const S = story ? 1.75 : 1;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not supported');
  // a detached canvas would inherit nothing: left-to-right like the live field, whatever the page language
  ctx.direction = 'ltr';

  await document.fonts?.ready;
  const items = [...input.items].sort((a, b) => a.coin.rank - b.coin.rank).slice(0, story ? 120 : 150);
  if (withImages) {
    const urls = items.map((i) => i.coin.image).filter((u): u is string => !!u);
    await images.preload(urls, 3000);
  }

  // --- background
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * 0.5, h * 0.5, Math.max(w, h) * 0.6, 'rgba(255,255,255,0.025)');

  const pad = story ? 64 : 40;
  const headerH = story ? 260 : 96;
  const footerH = story ? 520 : 124;
  const area: Rect = { x: pad * 0.5, y: headerH, w: w - pad, h: h - headerH - footerH };

  // --- bubbles
  const nodes = packItems(items, area, input.metric, tf);
  nodes.sort((a, b) => b.r - a.r);
  const festive = isFestiveSeason();
  const hats = hatWearers(nodes.map((n) => n.coin.id));
  for (const n of nodes) {
    drawBubble(ctx, {
      x: n.x,
      y: n.y,
      r: n.r,
      coin: n.coin,
      tf,
      content: input.content,
      color: input.color,
      time: 0,
      phase: Math.PI / 2,
      muted: input.muted?.ids.has(n.coin.id) ? input.muted.label : null,
      hot: !input.muted?.ids.has(n.coin.id) && isHot(n.coin),
      alpha: 1,
      ring: 'none',
      starred: false,
      trending: input.trending?.has(n.coin.id) ?? false,
      img: withImages && n.coin.image ? images.get(n.coin.image, true) : null,
      minTextR: 10,
      festive: festive && n.r >= FESTIVE_MIN_R ? festiveKind(hats.has(n.coin.id), input.trending?.has(n.coin.id) ?? false) : null,
    });
  }

  // --- header
  const date = new Date(input.updatedAt || Date.now());
  const dateStr =
    date.toLocaleString(getLocale(), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
    }) + ' UTC';

  ctx.textBaseline = 'middle';
  const brandY = story ? 110 : headerH / 2 - 8;
  drawRadarMark(ctx, pad + 22 * S, brandY, 22 * S);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${30 * S}px ${CANVAS_FONT}`;
  ctx.fillText('VOL·RADAR', pad + 56 * S, brandY - 2 * S);
  ctx.fillStyle = 'rgba(203,213,225,0.7)';
  ctx.font = `500 ${15 * S}px ${CANVAS_FONT}`;
  fillTextAuto(
    ctx,
    t('snap.subtitle', { preset: input.presetLabel, tf: TF_LABEL[tf], metric: t(`metric.${input.metric}`) }),
    pad + 56 * S,
    brandY + 28 * S,
    // keep clear of the date / mood pill on the right in the 1200×675 layout
    story ? w - pad * 2 - 56 * S : w * 0.55,
  );

  if (story) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(203,213,225,0.85)';
    ctx.font = `600 ${15 * S}px ${CANVAS_FONT}`;
    fillTextAuto(ctx, dateStr, pad, 206);
    if (input.sentiment) moodPill(ctx, input.sentiment, tf, w - pad, 206, S, 'right');
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(203,213,225,0.85)';
    ctx.font = `600 ${15}px ${CANVAS_FONT}`;
    fillTextAuto(ctx, dateStr, w - pad, brandY - 10);
    if (input.sentiment) moodPill(ctx, input.sentiment, tf, w - pad, brandY + 20, 1, 'right');
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, headerH - 6);
  ctx.lineTo(w - pad, headerH - 6);
  ctx.moveTo(pad, h - footerH + 6);
  ctx.lineTo(w - pad, h - footerH + 6);
  ctx.stroke();

  // --- footer: top-3 gainers + watermark
  const gainers = items
    .map((i) => i.coin)
    .filter((c) => (c.change[tf] ?? -Infinity) > -Infinity)
    .sort((a, b) => (b.change[tf] ?? 0) - (a.change[tf] ?? 0))
    .slice(0, 3);

  const footTop = h - footerH + 6;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(203,213,225,0.6)';
  ctx.font = `700 ${12 * S}px ${CANVAS_FONT}`;
  fillTextAuto(ctx, t('snap.topGainers', { tf: TF_LABEL[tf] }), pad, footTop + (story ? 50 : 22));

  if (story) {
    const cardH = 84;
    gainers.forEach((c, i) => {
      gainerCard(ctx, c, tf, withImages, pad, footTop + 80 + i * (cardH + 14), w - pad * 2, cardH, S, i + 1);
    });
  } else {
    const gap = 14;
    const cardW = (w - pad * 2 - gap * 2 - 260) / 3;
    gainers.forEach((c, i) => {
      gainerCard(ctx, c, tf, withImages, pad + i * (cardW + gap), footTop + 38, cardW, 58, 1, i + 1);
    });
  }

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = `700 ${14 * S}px ${CANVAS_FONT}`;
  ctx.fillText('VOL·RADAR', w - pad, h - (story ? 62 : 46));
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.font = `500 ${12 * S}px ${CANVAS_FONT}`;
  ctx.fillText(input.watermark, w - pad, h - (story ? 30 : 26));

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png');
    } catch (e) {
      reject(e);
    }
  });
}

interface PackedCoin extends PackNode {
  coin: Coin;
}

function packItems(items: SnapshotItem[], area: Rect, metric: SizeMetric, tf: Timeframe): PackedCoin[] {
  const radii = computeRadii(
    items.map((i) => sizeWeight(i.coin, metric, tf)),
    area.w,
    area.h,
    0.6,
  );
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const i of items) {
    minX = Math.min(minX, i.x);
    maxX = Math.max(maxX, i.x);
    minY = Math.min(minY, i.y);
    maxY = Math.max(maxY, i.y);
  }
  const bw = maxX - minX;
  const bh = maxY - minY;
  const nodes: PackedCoin[] = items.map((it, i) => ({
    coin: it.coin,
    r: radii[i],
    x: bw > 1 ? area.x + ((it.x - minX) / bw) * area.w : area.x + Math.random() * area.w,
    y: bh > 1 ? area.y + ((it.y - minY) / bh) * area.h : area.y + Math.random() * area.h,
  }));
  relaxPacking(nodes, area, 260);
  return nodes;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

function drawRadarMark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.strokeStyle = 'rgba(77,171,115,0.4)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(77,171,115,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = rgba(NEON, 1);
  ctx.beginPath();
  ctx.arc(x + r * 0.38, y - r * 0.38, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e05555';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y + r * 0.28, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function moodPill(
  ctx: CanvasRenderingContext2D,
  s: Sentiment,
  tf: Timeframe,
  x: number,
  y: number,
  S: number,
  align: 'left' | 'right',
): void {
  const text = t('snap.mood', { i: s.index, label: t(`mood.${s.label}`), v: formatPct(s.weightedChange[tf]) });
  ctx.font = `600 ${13 * S}px ${CANVAS_FONT}`;
  const tw = ctx.measureText(text).width;
  const ph = 28 * S;
  const pw = tw + 34 * S;
  const px = align === 'right' ? x - pw : x;
  const col = changeColor((s.index - 50) / 5, '24h');
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.roundRect(px, y - ph / 2, pw, ph, ph / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = rgba(col, 1);
  ctx.beginPath();
  ctx.arc(px + 14 * S, y, 4.5 * S, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(226,232,240,0.9)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fillTextAuto(ctx, text, px + 25 * S, y + 1);
}

function gainerCard(
  ctx: CanvasRenderingContext2D,
  c: Coin,
  tf: Timeframe,
  withImages: boolean,
  x: number,
  y: number,
  cw: number,
  ch: number,
  S: number,
  place: number,
): void {
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, cw, ch, 14 * S * 0.8);
  ctx.fill();
  ctx.stroke();
  const cy = y + ch / 2;
  const lr = ch * 0.3;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(203,213,225,0.45)';
  ctx.font = `700 ${13 * S}px ${CANVAS_FONT}`;
  ctx.fillText(`#${place}`, x + 12 * S, cy);
  const logoX = x + 44 * S + lr;
  drawLogo(ctx, withImages && c.image ? images.get(c.image, true) : null, c.symbol, logoX, cy, lr);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${17 * S}px ${CANVAS_FONT}`;
  ctx.fillText(c.symbol, logoX + lr + 10 * S, cy - 9 * S);
  ctx.fillStyle = 'rgba(203,213,225,0.6)';
  ctx.font = `500 ${12 * S}px ${CANVAS_FONT}`;
  ctx.fillText(formatPrice(c.price), logoX + lr + 10 * S, cy + 11 * S);
  ctx.textAlign = 'right';
  ctx.fillStyle = rgba(changeColor(c.change[tf], tf), 1);
  ctx.font = `800 ${20 * S}px ${CANVAS_FONT}`;
  ctx.fillText(formatPct(c.change[tf]), x + cw - 14 * S, cy);
}
