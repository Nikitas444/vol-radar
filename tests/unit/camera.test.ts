import { describe, expect, it } from 'vitest';
import {
  approach,
  clampCamera,
  IDENTITY,
  isZoomed,
  MAX_ZOOM,
  panBy,
  pinch,
  toScreen,
  toWorld,
  wheelFactor,
  zoomAt,
} from '../../src/canvas/camera';

const W = 400;
const H = 800;

describe('camera', () => {
  it('world ↔ screen round-trip', () => {
    const c = { scale: 2.5, x: -120, y: -300 };
    const w = toWorld(c, 77, 412);
    const s = toScreen(c, w.x, w.y);
    expect(s.x).toBeCloseTo(77);
    expect(s.y).toBeCloseTo(412);
  });

  it('zooming keeps the point under the finger / cursor in place', () => {
    const c = zoomAt(IDENTITY, 3, 100, 600, W, H);
    expect(c.scale).toBe(3);
    const before = toWorld(IDENTITY, 100, 600);
    const after = toScreen(c, before.x, before.y);
    expect(after.x).toBeCloseTo(100);
    expect(after.y).toBeCloseTo(600);
  });

  it('never zooms out past the whole field or beyond the max', () => {
    expect(zoomAt(IDENTITY, 0.2, 200, 200, W, H)).toEqual(IDENTITY);
    expect(zoomAt(IDENTITY, 100, 200, 200, W, H).scale).toBe(MAX_ZOOM);
    expect(isZoomed(IDENTITY)).toBe(false);
    expect(isZoomed(zoomAt(IDENTITY, 1.5, 0, 0, W, H))).toBe(true);
  });

  it('panning stops at the edges of the field', () => {
    const z = zoomAt(IDENTITY, 2, 200, 400, W, H);
    const far = panBy(z, 10_000, -10_000, W, H);
    expect(far.x).toBe(0);
    expect(far.y).toBe(H - H * 2);
    expect(panBy(IDENTITY, 50, 50, W, H)).toEqual(IDENTITY);
  });

  it('clamp repairs broken values', () => {
    expect(clampCamera({ scale: NaN, x: Infinity, y: -Infinity }, W, H)).toEqual(IDENTITY);
  });

  it('pinch: spreading fingers zooms around their midpoint, moving them pans', () => {
    const mid = { x: 200, y: 400 };
    const c = pinch(IDENTITY, mid, 100, mid, 250, W, H);
    expect(c.scale).toBeCloseTo(2.5);
    const anchor = toWorld(IDENTITY, mid.x, mid.y);
    const s = toScreen(c, anchor.x, anchor.y);
    expect(s.x).toBeCloseTo(200);
    expect(s.y).toBeCloseTo(400);
    const moved = pinch(IDENTITY, mid, 100, { x: 260, y: 400 }, 250, W, H);
    expect(moved.x).toBeCloseTo(c.x + 60);
  });

  it('wheel: down zooms out, up zooms in, trackpad pinch is more sensitive, spikes are capped', () => {
    expect(wheelFactor(100, 0, false)).toBeLessThan(1);
    expect(wheelFactor(-100, 0, false)).toBeGreaterThan(1);
    expect(wheelFactor(-10, 0, true)).toBeGreaterThan(wheelFactor(-10, 0, false));
    expect(wheelFactor(-5000, 0, false)).toBeCloseTo(wheelFactor(-120, 0, false));
    expect(wheelFactor(-3, 1, false)).toBeCloseTo(wheelFactor(-48, 0, false));
  });

  it('eases to the target and snaps when close', () => {
    const target = { scale: 3, x: -400, y: -800 };
    let c = IDENTITY;
    for (let i = 0; i < 60 && c !== target; i++) c = approach(c, target, 1);
    expect(c).toEqual(target);
  });
});
