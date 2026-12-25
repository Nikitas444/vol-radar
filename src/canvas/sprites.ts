import { bubbleColor, drawBubbleFace, drawHotGlow, type BubbleFace } from './drawBubble';

/**
 * A bubble drawn once into its own small canvas and then only moved around. Gradients and text are the
 * expensive part of a frame; text drawn straight onto the field also snaps to whole pixels, which makes
 * slowly drifting bubbles tremble. A sprite glides between pixels.
 */
export interface Sprite {
  canvas: HTMLCanvasElement;
  key: string;
  /** radius the face was drawn at, CSS px */
  r: number;
  /** half the side of the picture, CSS px */
  half: number;
}

/** stale sprites redrawn per frame: a data refresh is spread over several frames instead of one long one */
export const REDRAWS_PER_FRAME = 16;

let fontVersion = 0;
// text drawn before the web font arrived must be redrawn with it
if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', () => fontVersion++);

export function spriteKey(f: BubbleFace, text: string, dpr: number): string {
  return [f.r.toFixed(1), dpr, f.coin.symbol, text, bubbleColor(f.coin, f.coin.change[f.tf], f).map((v) => Math.round(v / 6)).join(), f.img ? 1 : 0, f.starred ? 1 : 0, f.trending ? 1 : 0, f.festive ?? '', f.muted ?? '', fontVersion].join('|');
}

/** draws `face` into `old`'s canvas when there is one */
export function renderSprite(face: BubbleFace, key: string, dpr: number, old: Sprite | null): Sprite {
  // room for the badges and a hat above the rim
  const half = Math.max(face.r * (face.festive?.startsWith('hat') ? 1.5 : 1.22), face.r + 8);
  const side = Math.ceil(half * 2 * dpr);
  const canvas = old?.canvas ?? document.createElement('canvas');
  canvas.width = side; // also clears it
  canvas.height = side;
  const ctx = canvas.getContext('2d')!;
  ctx.direction = 'ltr';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = side / dpr / 2;
  drawBubbleFace(ctx, { ...face, x: c, y: c });
  return { canvas, key, r: face.r, half: c };
}

/** iOS keeps canvas memory until the size is dropped */
export function freeSprite(s: Sprite | null): void {
  if (s) s.canvas.width = s.canvas.height = 0;
}

const flashes = new Map<string, HTMLCanvasElement>();
/** a glimmer of the rim when a live price ticks: `color` is «r,g,b» */
export function drawFlash(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number): void {
  let c = flashes.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 256;
    const g2 = c.getContext('2d')!;
    const g = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0.5, `rgba(${color},0)`);
    g.addColorStop(0.76, `rgba(${color},0.55)`);
    g.addColorStop(0.8, `rgba(${color},0.75)`);
    g.addColorStop(1, `rgba(${color},0)`);
    g2.fillStyle = g;
    g2.fillRect(0, 0, 256, 256);
    flashes.set(color, c);
  }
  const half = r / 0.79;
  ctx.globalAlpha = alpha;
  ctx.drawImage(c, x - half, y - half, half * 2, half * 2);
}

let glow: HTMLCanvasElement | null = null;
/** the pulsing gold glow, one picture for every hot bubble: the pulse is its size and opacity */
export function drawGlowSprite(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, pulse: number, alpha: number): void {
  if (!glow) {
    glow = document.createElement('canvas');
    glow.width = glow.height = 512;
    drawHotGlow(glow.getContext('2d')!, 256, 256, 256 / 1.286, 1);
  }
  const spread = Math.max(6, r * 0.22) * (0.75 + pulse * 0.55);
  const outer = r + spread;
  ctx.globalAlpha = alpha * (0.47 + 0.53 * pulse);
  ctx.drawImage(glow, x - outer, y - outer, outer * 2, outer * 2);
}
