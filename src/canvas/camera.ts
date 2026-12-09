/**
 * Zoom camera for the bubble field: screen = world · scale + offset.
 * The world is the canvas itself at scale 1, so the view can never leave it:
 * zooming in shows a part of the same picture, zooming out stops at the whole.
 */
export interface Camera {
  scale: number;
  x: number;
  y: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 6;
/** below this the camera counts as "not zoomed" */
export const ZOOM_EPS = 0.01;

export const IDENTITY: Camera = { scale: 1, x: 0, y: 0 };

export const isZoomed = (c: Camera): boolean => c.scale > MIN_ZOOM + ZOOM_EPS;

export function toWorld(c: Camera, sx: number, sy: number): { x: number; y: number } {
  return { x: (sx - c.x) / c.scale, y: (sy - c.y) / c.scale };
}

export function toScreen(c: Camera, wx: number, wy: number): { x: number; y: number } {
  return { x: wx * c.scale + c.x, y: wy * c.scale + c.y };
}

/** keep scale in range and the viewport inside the w × h world */
export function clampCamera(c: Camera, w: number, h: number): Camera {
  const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number.isFinite(c.scale) ? c.scale : 1));
  const x = Math.min(0, Math.max(w - w * scale, Number.isFinite(c.x) ? c.x : 0));
  const y = Math.min(0, Math.max(h - h * scale, Number.isFinite(c.y) ? c.y : 0));
  return { scale, x, y };
}

/** scale the view so that the world point under screen point (sx, sy) stays under it */
export function zoomAt(c: Camera, factor: number, sx: number, sy: number, w: number, h: number): Camera {
  const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, c.scale * factor));
  const k = scale / c.scale;
  return clampCamera({ scale, x: sx - (sx - c.x) * k, y: sy - (sy - c.y) * k }, w, h);
}

export function panBy(c: Camera, dx: number, dy: number, w: number, h: number): Camera {
  return clampCamera({ scale: c.scale, x: c.x + dx, y: c.y + dy }, w, h);
}

/**
 * Two-finger gesture: the world point that was under the start midpoint follows the current midpoint,
 * scaled by how far the fingers spread — pinch and pan in one move.
 */
export function pinch(
  start: Camera,
  startMid: { x: number; y: number },
  startDist: number,
  mid: { x: number; y: number },
  dist: number,
  w: number,
  h: number,
): Camera {
  const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, start.scale * (dist / Math.max(1, startDist))));
  const anchor = toWorld(start, startMid.x, startMid.y);
  return clampCamera({ scale, x: mid.x - anchor.x * scale, y: mid.y - anchor.y * scale }, w, h);
}

/** wheel / trackpad delta → zoom factor; ctrl+wheel is a trackpad pinch and reports small deltas */
export function wheelFactor(deltaY: number, deltaMode: number, ctrlKey: boolean): number {
  const px = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
  const k = ctrlKey ? 0.01 : 0.0022;
  return Math.exp(-Math.max(-120, Math.min(120, px)) * k);
}

/** frame-rate independent approach of the current camera to the target */
export function approach(cur: Camera, target: Camera, dt: number): Camera {
  const a = 1 - Math.pow(1 - 0.3, dt);
  const next = {
    scale: cur.scale + (target.scale - cur.scale) * a,
    x: cur.x + (target.x - cur.x) * a,
    y: cur.y + (target.y - cur.y) * a,
  };
  const done =
    Math.abs(next.scale - target.scale) < 0.001 && Math.abs(next.x - target.x) < 0.25 && Math.abs(next.y - target.y) < 0.25;
  return done ? { ...target } : next;
}
