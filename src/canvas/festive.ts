/** New Year decorations on the bubbles: a Santa hat with snowflakes, or a gift box. Drawn in code, no pictures to load. */
export type Festive = 'hat' | 'gift';

/** 25 December – 14 January (both included), by the visitor's own calendar */
export function isFestiveSeason(d = new Date()): boolean {
  const m = d.getMonth();
  return (m === 11 && d.getDate() >= 25) || (m === 0 && d.getDate() <= 14);
}

/** on-screen radius below which a bubble stays plain */
export const FESTIVE_MIN_R = 20;

/** Half the bubbles get a hat, half a gift; always the same one for a coin. Badges sit at the top, so badged coins get the gift. */
export function festiveFor(id: string, badged: boolean): Festive {
  if (badged) return 'gift';
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 2 ? 'hat' : 'gift';
}

const TAU = Math.PI * 2;

export function drawFestive(ctx: CanvasRenderingContext2D, kind: Festive, x: number, y: number, r: number): void {
  if (kind === 'gift') {
    drawGift(ctx, x + r * 0.7, y + r * 0.68, r * 0.4);
    return;
  }
  drawFlake(ctx, x - r * 0.64, y - r * 0.36, r * 0.13);
  drawFlake(ctx, x + r * 0.66, y - r * 0.3, r * 0.11);
  drawFlake(ctx, x - r * 0.52, y + r * 0.62, r * 0.1);
  drawHat(ctx, x, y, r);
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

/** sits on the rim, tilted to the right; the logo below stays visible */
function drawHat(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.38);
  ctx.translate(0, -r * 0.93);
  const w = r * 0.42;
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
  ctx.bezierCurveTo(w * 1.05, -w * 0.4, w * 0.9, -w * 0.45, w * 0.75, -w * 0.45);
  ctx.quadraticCurveTo(w * 0.85, -w * 0.25, w * 0.9, 0);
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
