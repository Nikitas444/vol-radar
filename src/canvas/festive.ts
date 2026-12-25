/** New Year decorations on the bubbles: a Santa hat with snowflakes, or a gift box. Drawn in code, no pictures to load. */
export type Festive = 'hat' | 'hat-top' | 'gift';

/** 25 December – 14 January (both included), by the visitor's own calendar */
export function isFestiveSeason(d = new Date()): boolean {
  const m = d.getMonth();
  return (m === 11 && d.getDate() >= 25) || (m === 0 && d.getDate() <= 14);
}

/** on-screen radius below which a bubble stays plain */
export const FESTIVE_MIN_R = 20;

const hash = (id: string): number => {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
};

/**
 * Which of the coins on screen wear a hat (with snowflakes); the others get a gift. A coin's own draw decides,
 * but a short list (the watchlist) can draw the same for everyone, so at least ~40% get each. The same set of
 * coins always gives the same answer, whatever their order.
 */
export function hatWearers(ids: string[]): Set<string> {
  const n = ids.length;
  const order = [...ids].sort((a, b) => (hash(a) >>> 1) - (hash(b) >>> 1) || (a < b ? -1 : 1));
  const hats = order.filter((id) => hash(id) % 2 === 1);
  const gifts = order.filter((id) => hash(id) % 2 === 0);
  const minHats = Math.ceil(n * 0.4);
  const minGifts = n < 2 ? 0 : Math.max(1, Math.floor(n * 0.4));
  while (hats.length < minHats) hats.push(gifts.shift()!);
  while (gifts.length < minGifts) gifts.push(hats.shift()!);
  return new Set(hats);
}

/** The star and the flame sit at the top corners: a badged coin wears a smaller hat right on top, between them. */
export const festiveKind = (hat: boolean, badged: boolean): Festive => (hat ? (badged ? 'hat-top' : 'hat') : 'gift');

const TAU = Math.PI * 2;

/** `noted`: there is a word at the bottom of the bubble, the decoration keeps clear of it */
export function drawFestive(ctx: CanvasRenderingContext2D, kind: Festive, x: number, y: number, r: number, noted = false): void {
  if (kind === 'gift') {
    if (noted) drawGift(ctx, x + r * 0.76, y + r * 0.76, r * 0.3);
    else drawGift(ctx, x + r * 0.7, y + r * 0.68, r * 0.4);
    return;
  }
  drawFlake(ctx, x - r * 0.64, y - r * 0.36, r * 0.13);
  drawFlake(ctx, x + r * 0.66, y - r * 0.3, r * 0.11);
  if (!noted) drawFlake(ctx, x - r * 0.4, y + r * 0.76, r * 0.1);
  if (kind === 'hat-top') drawHat(ctx, x, y, r, 0, 0.33);
  else drawHat(ctx, x, y, r, 0.38, 0.42);
}

function drawFlake(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(150,210,255,0.85)';
  ctx.lineWidth = s * 0.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s);
    ctx.moveTo(-s * 0.3, -s * 0.9);
    ctx.lineTo(0, -s * 0.58);
    ctx.lineTo(s * 0.3, -s * 0.9);
    ctx.rotate(Math.PI / 3);
  }
  ctx.stroke();
  ctx.restore();
}

/** sits on the rim, `tilt` radians to the right of the top; the logo below stays visible */
function drawHat(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tilt: number, size: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.translate(0, -r * 0.93);
  const w = r * size;
  // cone with a drooping tip
  const g = ctx.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, '#ff3b3b');
  g.addColorStop(0.55, '#e01818');
  g.addColorStop(1, '#9c0b0b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w * 0.9, 0);
  ctx.bezierCurveTo(-w * 0.75, -w * 0.75, -w * 0.2, -w * 1.15, w * 0.45, -w * 0.95);
  ctx.bezierCurveTo(w * 0.95, -w * 0.8, w * 1.25, -w * 0.45, w * 1.3, -w * 0.1);
  ctx.lineTo(w * 0.9, 0);
  ctx.closePath();
  ctx.fill();
  // fur band and pompom
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.36;
  ctx.strokeStyle = '#f7f7f7';
  ctx.beginPath();
  ctx.moveTo(-w * 0.95, w * 0.08);
  ctx.quadraticCurveTo(0, -w * 0.14, w * 0.95, w * 0.08);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w * 1.32, w * 0.02, w * 0.24, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawGift(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  const h = s / 2;
  ctx.fillStyle = '#d92020';
  ctx.fillRect(-h * 0.88, -h * 0.35, s * 0.88, s * 0.82);
  ctx.fillStyle = '#ff4040';
  ctx.fillRect(-h, -h * 0.62, s, s * 0.24);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(-s * 0.08, -h * 0.62, s * 0.16, s * 0.955);
  // bow
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = s * 0.09;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * s * 0.16, -h * 0.85, s * 0.16, s * 0.09, -side * 0.45, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}
