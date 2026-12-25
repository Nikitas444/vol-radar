import type { CanvasMode, Coin, ColorMode, ContentMetric, SizeMetric, Timeframe } from '../types/market';
import { TF_LABEL } from '../lib/constants';
import { t } from '../i18n';
import { isHot } from '../lib/metrics';
import { NEON, rgba } from './colors';
import { CANVAS_FONT, contentText, drawBubble, drawRing, fillTextAuto, hotPulse, type BubbleFace, type RingKind } from './drawBubble';
import { FESTIVE_MIN_R, festiveKind, hatWearers, isFestiveSeason } from './festive';
import { getPalette } from './colors';
import { drawFlash, drawGlowSprite, freeSprite, REDRAWS_PER_FRAME, renderSprite, spriteKey, type Sprite } from './sprites';
import { images } from './imageCache';
import { approach, clampCamera, IDENTITY, isZoomed, panBy, pinch, toWorld, wheelFactor, zoomAt, type Camera } from './camera';
import {
  buildQuadrantScale,
  computeRadii,
  quadrantXY,
  sizeWeight,
  xForChange,
  yForRatio,
  type QuadrantScale,
  type Rect,
} from './layout';

export interface EngineOptions {
  mode: CanvasMode;
  tf: Timeframe;
  metric: SizeMetric;
  content: ContentMetric;
  color: ColorMode;
  /** smaller bubbles with air around them: the watchlist is short and would fill the screen with giants */
  roomy: boolean;
  frozen: boolean;
  /** false pauses rendering entirely (e.g. while the table view is shown) */
  active: boolean;
  highlight: ReadonlySet<string> | null;
  selectedId: string | null;
  watchlist: ReadonlySet<string>;
  /** ids of coins in the trending searches */
  trending: ReadonlySet<string>;
  /** coins shown as «not there yet» and the word for it */
  muted: { ids: ReadonlySet<string>; label: string } | null;
}

export interface EngineCallbacks {
  onSelect: (coin: Coin) => void;
  /** x/y in CSS pixels relative to the canvas */
  onHover: (coin: Coin | null, x: number, y: number) => void;
  /** the view got zoomed in (true) or back to the whole field (false) */
  onZoom?: (zoomed: boolean) => void;
}

export interface SnapshotItem {
  coin: Coin;
  x: number;
  y: number;
}

interface BubbleNode {
  coin: Coin;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  baseR: number;
  tx: number;
  ty: number;
  alive: boolean;
  /** 0..1 enter/exit animation */
  life: number;
  phase: number;
  /** weightless drift: two slow angular frequencies (rad/s) and four phases per bubble */
  f1: number;
  f2: number;
  p1: number;
  p2: number;
  p3: number;
  p4: number;
  sprite: Sprite | null;
  /** glimmer of a live price: 1 → 0, the sign is the direction */
  flash: number;
  /** ms since the swelling before a burst began; -1 = not swelling */
  charge: number;
  /** ms the place stays empty after a burst, so the burst is seen */
  rest: number;
}

/** A bubble grabbed with the mouse/finger. Click = press without moving; drag & release = throw. */
interface DragState {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  /** grab point relative to the bubble centre, so it doesn't jump under the cursor */
  offX: number;
  offY: number;
  moved: boolean;
  lastX: number;
  lastY: number;
  lastT: number;
  /** smoothed pointer velocity, px per 60 fps frame */
  vx: number;
  vy: number;
}

/** a press on empty space: pans the zoomed view, a quick tap counts towards a double tap */
interface PanState {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  moved: boolean;
}

interface PinchState {
  start: Camera;
  mid: { x: number; y: number };
  dist: number;
}

/** double tap on empty space: zoom in this much (or back out when already zoomed) */
const TAP_ZOOM = 2.5;

/** cruising speed of a small bubble, px per 60 fps frame (~30 px/s) */
const DRIFT_SPEED = 0.5;
/** max release speed of a thrown bubble, px per frame */
const MAX_THROW = 18;
/** how quickly velocity steers towards the drift field — low = more inertia, smoother turns */
const DRIFT_STEER = 0.025;
/** the matrix: collision tolerance in px (stays within the visual gap between bubbles) */
const SLOP = 0.6;
/** floating bubbles: gap kept between them, px. Inside it they push each other gently, as with springs */
const GAP = 4;
/** push per px of the gap taken up, px / frame² */
const CONTACT_SPRING = 0.012;
/** share of the closing speed absorbed per frame in a full contact */
const CONTACT_DAMPING = 0.12;
/** closing speed above which a hit (a thrown bubble) passes its momentum on at once, px / frame */
const HIT_SPEED = 1.5;
/** the bubble grows back this long after the burst */
const REST_MS = 900;
/** a bubble swells this long before it bursts */
export const CHARGE_MS = 750;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));


export class BubbleEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly cb: EngineCallbacks;
  private readonly ro: ResizeObserver;

  private nodes = new Map<string, BubbleNode>();
  private drawOrder: BubbleNode[] = [];
  private opts: EngineOptions = {
    mode: 'physics',
    tf: '24h',
    metric: 'marketCap',
    content: 'change',
    color: 'change',
    roomy: false,
    frozen: false,
    active: true,
    highlight: null,
    selectedId: null,
    watchlist: new Set(),
    trending: new Set(),
    muted: null,
  };

  private width = 0;
  private height = 0;
  private dpr = 1;
  private insets = { top: 0, bottom: 0 };
  private layoutDirty = true;
  private plot: Rect | null = null;
  private qScale: QuadrantScale | null = null;
  private quadAlpha = 0;
  private festive = isFestiveSeason();
  private hats: ReadonlySet<string> = new Set();

  private drag: DragState | null = null;
  private hoverId: string | null = null;

  /** zoom: `cam` is drawn, `camTarget` is where it eases to (wheel, reset); gestures move both at once */
  private cam: Camera = IDENTITY;
  private camTarget: Camera = IDENTITY;
  private zoomed = false;
  /** screen positions of fingers currently on the canvas */
  private touches = new Map<number, { x: number; y: number }>();
  private pinchState: PinchState | null = null;
  private pan: PanState | null = null;
  private lastTap = { t: 0, x: 0, y: 0 };

  private onBurst: ((at: { x: number; y: number; r: number }) => void) | null = null;

  private raf = 0;
  private last = 0;
  private time = 0;
  private readonly motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(canvas: HTMLCanvasElement, cb: EngineCallbacks) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported');
    // right-to-left pages: text on the field keeps a left-to-right base (axis arrows, signs, numbers);
    // resizing resets this to "inherit", which the canvas's own dir="ltr" answers the same way
    ctx.direction = 'ltr';
    this.canvas = canvas;
    this.ctx = ctx;
    this.cb = cb;
    canvas.style.cursor = 'default';

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();

    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('dblclick', this.onDblClick);

    this.raf = requestAnimationFrame(this.frame);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    for (const n of this.nodes.values()) freeSprite(n.sprite);
    this.ro.disconnect();
    const c = this.canvas;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('pointercancel', this.onUp);
    c.removeEventListener('pointerleave', this.onLeave);
    c.removeEventListener('wheel', this.onWheel);
    c.removeEventListener('dblclick', this.onDblClick);
  }

  // -------------------------------------------------------------------------
  // public API

  setData(coins: Coin[]): void {
    const ids = new Set<string>();
    for (const coin of coins) {
      ids.add(coin.id);
      const existing = this.nodes.get(coin.id);
      if (existing) {
        existing.coin = coin;
        existing.alive = true;
      } else {
        this.nodes.set(coin.id, this.spawn(coin));
      }
    }
    for (const n of this.nodes.values()) if (!ids.has(n.coin.id)) n.alive = false;
    this.festive = isFestiveSeason();
    this.hats = hatWearers([...ids]);
    this.layoutDirty = true;
  }

  setOptions(next: Partial<EngineOptions>): void {
    const prev = this.opts;
    this.opts = { ...prev, ...next };
    if (next.mode !== undefined && next.mode !== prev.mode) {
      this.layoutDirty = true;
      this.resetZoom();
    }
    // resuming the animation returns to the whole field
    if (next.frozen === false && prev.frozen) this.resetZoom();
    if ((next.tf !== undefined && next.tf !== prev.tf) || (next.metric !== undefined && next.metric !== prev.metric)) {
      this.layoutDirty = true;
    }
    if (next.roomy !== undefined && next.roomy !== prev.roomy) this.layoutDirty = true;
    if (next.active && !prev.active) this.resize();
  }

  /** a live price moved: the rim lights up for a second */
  glimmer(id: string, dir: 1 | -1): void {
    const n = this.nodes.get(id);
    if (n && !this.motionQuery.matches) n.flash = dir;
  }

  private spot(n: BubbleNode): { x: number; y: number; r: number } {
    const box = this.canvas.getBoundingClientRect();
    const c = this.cam;
    return { x: box.left + n.x * c.scale + c.x, y: box.top + n.y * c.scale + c.y, r: n.r * c.scale };
  }

  /** where a coin's bubble is on the page, null when it is not on the field */
  locate(id: string): { x: number; y: number; r: number } | null {
    const n = this.nodes.get(id);
    return this.opts.active && n?.alive && n.r > 2 ? this.spot(n) : null;
  }

  /** the bubble swells, bursts (`onBurst` gets the place), pushes its neighbours away and grows anew */
  explode(id: string, onBurst: (at: { x: number; y: number; r: number }) => void): boolean {
    if (!this.locate(id)) return false;
    this.nodes.get(id)!.charge = 0;
    this.onBurst = onBurst;
    return true;
  }

  /** neighbours are pushed away from a point, the closer the harder */
  shock(id: string, power: number): void {
    const c = this.nodes.get(id);
    if (!c || this.opts.mode !== 'physics' || this.opts.frozen) return;
    const reach = Math.max(this.width, this.height) * 0.55;
    for (const n of this.nodes.values()) {
      if (n === c) continue;
      const dx = n.x - c.x;
      const dy = n.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      const k = 1 - d / reach;
      if (k <= 0) continue;
      const v = (power * k * k) / Math.sqrt(Math.max(1, n.r / 24));
      n.vx += (dx / d) * v;
      n.vy += (dy / d) * v;
    }
  }

  setInsets(top: number, bottom: number): void {
    if (top === this.insets.top && bottom === this.insets.bottom) return;
    this.insets = { top, bottom };
    this.layoutDirty = true;
  }

  /** smoothly back to the whole field */
  resetZoom(): void {
    this.setCamTarget(IDENTITY);
  }

  private setCamTarget(c: Camera, immediate = false): void {
    this.camTarget = c;
    if (immediate) this.cam = c;
    const z = isZoomed(c);
    if (z !== this.zoomed) {
      this.zoomed = z;
      this.cb.onZoom?.(z);
    }
  }

  /** Current on-screen layout (world coords), used to seed the snapshot packing. */
  getSnapshotItems(): SnapshotItem[] {
    return [...this.nodes.values()].filter((n) => n.alive).map((n) => ({ coin: n.coin, x: n.x, y: n.y }));
  }

  // -------------------------------------------------------------------------
  // layout

  private safeRect(): Rect {
    const top = this.insets.top;
    return {
      x: 6,
      y: top,
      w: Math.max(50, this.width - 12),
      h: Math.max(80, this.height - top - this.insets.bottom),
    };
  }

  private quadrantRect(): Rect {
    const s = this.safeRect();
    const narrow = this.width < 640;
    const left = narrow ? 34 : 64;
    const right = narrow ? 12 : 28;
    const top = narrow ? 34 : 40;
    const bottom = narrow ? 40 : 48;
    return { x: s.x + left, y: s.y + top, w: Math.max(40, s.w - left - right), h: Math.max(40, s.h - top - bottom) };
  }

  /** New bubbles appear at a random spot inside the area with r = 0 and grow, pushing neighbours aside. */
  private spawn(coin: Coin): BubbleNode {
    const s = this.safeRect();
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h / 2;
    const x = s.x + Math.random() * s.w;
    const y = s.y + Math.random() * s.h;
    const rnd = () => Math.random() * Math.PI * 2;
    return {
      coin,
      x,
      y,
      vx: 0,
      vy: 0,
      r: 0,
      baseR: 0,
      tx: cx,
      ty: cy,
      alive: true,
      life: 0,
      phase: rnd(),
      // periods of ~30–80 s, never exactly equal → every bubble wanders on its own path
      f1: 0.08 + Math.random() * 0.13,
      f2: 0.08 + Math.random() * 0.13,
      p1: rnd(),
      p2: rnd(),
      p3: rnd(),
      p4: rnd(),
      sprite: null,
      flash: 0,
      charge: -1,
      rest: 0,
    };
  }

  private relayout(): void {
    this.layoutDirty = false;
    if (this.width < 1) return;
    const alive = [...this.nodes.values()].filter((n) => n.alive);
    const { mode, metric, tf, roomy } = this.opts;
    const isQ = mode === 'quadrant';
    const area = isQ ? this.quadrantRect() : this.safeRect();
    const weights = alive.map((n) => sizeWeight(n.coin, metric, tf));
    const radii = computeRadii(weights, area.w, area.h, isQ ? 0.13 : roomy ? 0.42 : 0.64, roomy && !isQ ? 0.7 : 1);
    // live prices nudge every size a little all the time: a change under 1% is not worth redrawing a bubble
    alive.forEach((n, i) => {
      if (Math.abs(radii[i] - n.baseR) > n.baseR * 0.01) n.baseR = radii[i];
    });
    if (isQ) {
      this.plot = area;
      this.qScale = buildQuadrantScale(
        alive.map((n) => n.coin),
        tf,
      );
      for (const n of alive) {
        const p = quadrantXY(n.coin, tf, this.qScale, area);
        // coins beyond the scale are pinned to the edge: keep the whole bubble inside the plot, off the axis labels
        n.tx = clamp(p.x, area.x + n.baseR, Math.max(area.x + n.baseR, area.x + area.w - n.baseR));
        n.ty = clamp(p.y, area.y + n.baseR, Math.max(area.y + n.baseR, area.y + area.h - n.baseR));
      }
    }
  }

  // -------------------------------------------------------------------------
  // loop

  private frame = (t: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    if (!this.opts.active || this.width < 1) {
      this.last = t;
      return;
    }
    const dt = this.last ? clamp((t - this.last) / 16.667, 0.2, 3) : 1;
    this.last = t;
    this.time = t;
    if (this.layoutDirty) this.relayout();
    if (this.cam !== this.camTarget) this.cam = approach(this.cam, this.camTarget, dt);
    this.step(dt);
    this.render();
  };

  private step(dt: number): void {
    const ease = Math.min(1, 0.12 * dt);
    for (const n of this.nodes.values()) {
      if (n.rest > 0) n.rest -= dt * 16.667;
      else n.life += ((n.alive ? 1 : 0) - n.life) * ease;
      if (n.alive && n.life > 0.999) n.life = 1;
      const r = n.baseR * n.life;
      // lands exactly on the target: from then on the sprite is drawn without scaling
      n.r = Math.abs(r - n.r) < 0.05 ? r : n.r + (r - n.r) * ease;
      if (n.flash) n.flash = Math.abs(n.flash) < 0.03 ? 0 : n.flash * Math.pow(0.955, dt);
      if (n.charge >= 0) {
        n.charge += dt * 16.667;
        if (n.charge >= CHARGE_MS) {
          const at = this.spot(n);
          n.charge = -1;
          this.shock(n.coin.id, 9);
          n.r = 0;
          n.life = 0;
          n.rest = REST_MS;
          this.onBurst?.(at);
          this.onBurst = null;
        }
      }
      if (!n.alive && n.life < 0.02) {
        freeSprite(n.sprite);
        this.nodes.delete(n.coin.id);
      }
    }
    const drag = this.drag?.moved ? this.drag : null;
    if (drag) {
      // held still → the throw velocity fades, so "grab, stop, release" just drops the bubble
      drag.vx *= Math.pow(0.85, dt);
      drag.vy *= Math.pow(0.85, dt);
    }
    if (this.opts.frozen) return;

    const isQ = this.opts.mode === 'quadrant';
    const s = this.safeRect();
    // Matrix: springs towards coordinates. Bubbles: light drag only — motion is driven by the drift field.
    const damping = Math.pow(isQ ? 0.84 : 0.985, dt);
    const drift = this.motionQuery.matches ? 0 : DRIFT_SPEED;
    const tSec = this.time / 1000;
    const draggedId = drag?.id ?? null;
    const list = [...this.nodes.values()].filter((n) => n.alive || n.life > 0.1);

    // 1) forces. Physics mode has no pull towards the centre (nothing squeezes bubbles together).
    //    Each bubble floats along its own smooth drift field (sum of slow sines) with inertia,
    //    heavier bubbles drift slower, soft walls turn them back gently.
    for (const n of list) {
      if (n.coin.id === draggedId) {
        // follows the pointer (position is set in onMove); velocity is kept for collisions
        n.vx = drag!.vx;
        n.vy = drag!.vy;
        continue;
      }
      let ax = 0;
      let ay = 0;
      if (isQ) {
        ax = (n.tx - n.x) * 0.014;
        ay = (n.ty - n.y) * 0.014;
      } else {
        const mass = clamp(Math.sqrt(24 / Math.max(n.r, 6)), 0.3, 1.4);
        const calm = n.coin.id === this.hoverId ? 0.25 : 1; // hovered bubble slows down → easy to click
        const sp = drift * mass * calm;
        const dvx = sp * (Math.sin(tSec * n.f1 + n.p1) + 0.5 * Math.sin(tSec * n.f2 * 1.7 + n.p2)) * 0.67;
        const dvy = sp * (Math.cos(tSec * n.f2 + n.p3) + 0.5 * Math.sin(tSec * n.f1 * 1.3 + n.p4)) * 0.67;
        ax += (dvx - n.vx) * DRIFT_STEER;
        ay += (dvy - n.vy) * DRIFT_STEER;
        const l = s.x + n.r;
        const rg = s.x + s.w - n.r;
        const t = s.y + n.r;
        const b = s.y + s.h - n.r;
        if (n.x < l) ax += (l - n.x) * 0.02;
        else if (n.x > rg) ax += (rg - n.x) * 0.02;
        if (n.y < t) ay += (t - n.y) * 0.02;
        else if (n.y > b) ay += (b - n.y) * 0.02;
      }
      n.vx = (n.vx + ax * dt) * damping;
      n.vy = (n.vy + ay * dt) * damping;
      if (!isQ) {
        // a thrown bubble bounces off the edge; a drifting one is only turned back by the soft wall above,
        // flipping its small speed every frame would make it tremble there
        if ((n.x < s.x + n.r && n.vx < -HIT_SPEED) || (n.x > s.x + s.w - n.r && n.vx > HIT_SPEED)) n.vx *= -0.45;
        if ((n.y < s.y + n.r && n.vy < -HIT_SPEED) || (n.y > s.y + s.h - n.r && n.vy > HIT_SPEED)) n.vy *= -0.45;
      }
      n.x += n.vx * dt;
      n.y += n.vy * dt;
    }

    // 2) collisions. Floating bubbles: contacts act on the speed and grow from zero with the depth, so
    //    nothing jumps from one frame to the next; only bubbles that really overlap (growing, shoved by
    //    a dragged one) are also moved apart. In the matrix overlaps are allowed a little so bubbles
    //    can reach their coordinates.
    const passes = isQ ? 1 : 2;
    const strength = 0.25;
    const pad = isQ ? 1 : GAP;
    for (let pass = 0; pass < passes; pass++) {
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          const min = a.r + b.r + pad;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          if (dx > min || dx < -min || dy > min || dy < -min) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2) || 0.01;
          const depth = min - d;
          // matrix: sub-pixel contacts inside the padding are left alone, so resting chains don't creep
          if (isQ && depth < SLOP) continue;
          const nx = d2 > 0.0001 ? dx / d : Math.cos(i + j);
          const ny = d2 > 0.0001 ? dy / d : Math.sin(i + j);
          const overlap = (isQ ? depth - SLOP * 0.5 : Math.max(0, depth - GAP)) * strength;
          const ra = a.r * a.r;
          const rb = b.r * b.r;
          // the lighter bubble moves more; a grabbed bubble is immovable and shoves the others
          const ma = a.coin.id === draggedId ? 0 : b.coin.id === draggedId ? 1 : rb / (ra + rb || 1);
          const mb = 1 - ma;
          a.x -= nx * overlap * ma;
          a.y -= ny * overlap * ma;
          b.x += nx * overlap * mb;
          b.y += ny * overlap * mb;
          if (pass === 0) {
            const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            let dv = 0;
            if (isQ) {
              if (vn < 0) dv = vn;
            } else {
              const near = Math.min(1, depth / GAP);
              dv = -CONTACT_SPRING * Math.min(depth, GAP) * dt;
              if (vn < 0) dv += vn < -HIT_SPEED ? vn : vn * Math.min(1, CONTACT_DAMPING * near * dt);
            }
            a.vx += nx * dv * ma;
            a.vy += ny * dv * ma;
            b.vx -= nx * dv * mb;
            b.vy -= ny * dv * mb;
          }
        }
      }
    }

    // 3) the matrix settles completely; floating bubbles never stop (unless reduced motion)
    if (isQ || drift === 0) {
      for (const n of list) {
        if (n.vx * n.vx + n.vy * n.vy < 0.0025) {
          n.vx = 0;
          n.vy = 0;
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // render

  private render(): void {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();
    const cam = this.cam;
    ctx.setTransform(this.dpr * cam.scale, 0, 0, this.dpr * cam.scale, this.dpr * cam.x, this.dpr * cam.y);
    const px = 1 / cam.scale;

    const isQ = this.opts.mode === 'quadrant';
    this.quadAlpha += ((isQ ? 1 : 0) - this.quadAlpha) * 0.08;
    if (this.quadAlpha > 0.01) this.drawGrid(this.quadAlpha);

    const order = [...this.nodes.values()].sort((a, b) => b.r - a.r);
    this.drawOrder = order;

    const { highlight, selectedId, watchlist, trending, muted, tf, content, color } = this.opts;
    const hasHl = !!highlight && highlight.size > 0;
    // visible part of the world
    const vx0 = -cam.x * px;
    const vy0 = -cam.y * px;
    const vx1 = (this.width - cam.x) * px;
    const vy1 = (this.height - cam.y) * px;
    const minTextR = 9;
    const draggedId = this.drag?.moved ? this.drag.id : null;
    const deferred: [BubbleNode, RingKind][] = [];

    // zoomed in: drawn directly, so text stays sharp at any scale (the field is paused then)
    const direct = cam.scale !== 1;
    const snap = (v: number) => (this.opts.frozen ? Math.round(v * this.dpr) / this.dpr : v);
    let redraws = REDRAWS_PER_FRAME;

    const pal = getPalette();
    const upRgb = pal.up.join();
    const downRgb = pal.down.join();

    const draw = (n: BubbleNode, ring: RingKind, dim: boolean) => {
      const { coin } = n;
      const starred = watchlist.has(coin.symbol);
      const isTrending = trending.has(coin.id);
      const face: BubbleFace = {
        x: n.x,
        y: n.y,
        r: n.r,
        coin,
        tf,
        content,
        color,
        starred,
        trending: isTrending,
        muted: muted?.ids.has(coin.id) ? muted.label : null,
        img: coin.image ? images.get(coin.image) : null,
        minTextR,
        festive: this.festive && !isQ && n.baseR >= FESTIVE_MIN_R ? festiveKind(this.hats.has(coin.id), starred || isTrending) : null,
      };
      const alpha = (dim ? 0.22 : 1) * Math.min(1, n.life * 1.15);
      const hot = !face.muted && isHot(coin);
      if (direct) {
        drawBubble(ctx, { ...face, time: this.time, phase: n.phase, hot, alpha, ring, px });
        return;
      }
      if (alpha <= 0.01) return;
      face.r = Math.max(1, n.baseR);
      const key = spriteKey(face, contentText(coin, coin.change[tf], content), this.dpr);
      if (n.sprite?.key !== key && redraws > 0) {
        redraws--;
        n.sprite = renderSprite(face, key, this.dpr, n.sprite);
      }
      const sp = n.sprite;
      if (!sp) return; // its turn comes in a few frames
      let { x, y, r } = n;
      if (n.charge >= 0) {
        // swells and trembles, harder and harder, with a gold light building up around it
        const k = n.charge / CHARGE_MS;
        r *= 1 + 0.2 * k * k;
        x += Math.sin(this.time * 0.09) * 2.4 * k;
        y += Math.cos(this.time * 0.11) * 2.4 * k;
        drawGlowSprite(ctx, x, y, r, k, 1);
        drawGlowSprite(ctx, x, y, r * (1 + 0.12 * k), k, k);
      } else if (hot) drawGlowSprite(ctx, x, y, r, hotPulse(this.time, n.phase), alpha);
      ctx.globalAlpha = alpha;
      drawRing(ctx, x, y, r, ring, this.time);
      const half = sp.half * (r / sp.r);
      // paused: on whole device pixels, so the text is as sharp as it gets
      ctx.drawImage(sp.canvas, snap(x - half), snap(y - half), half * 2, half * 2);
      if (n.flash) drawFlash(ctx, x, y, r, n.flash > 0 ? upRgb : downRgb, Math.abs(n.flash) * alpha);
    };

    for (const n of order) {
      if (n.r < 0.5) continue;
      const pad = n.r * 1.5;
      if (n.x + pad < vx0 || n.x - pad > vx1 || n.y + pad < vy0 || n.y - pad > vy1) continue;
      const id = n.coin.id;
      const lit = hasHl && highlight!.has(id);
      const ring: RingKind =
        id === selectedId ? 'selected' : lit ? 'highlight' : id === this.hoverId || id === draggedId ? 'hover' : 'none';
      if (ring !== 'none') deferred.push([n, ring]);
      else draw(n, 'none', hasHl);
    }
    for (const [n, ring] of deferred) draw(n, ring, hasHl && !highlight!.has(n.coin.id));

    ctx.restore();
  }

  private drawGrid(alpha: number): void {
    const p = this.plot;
    const s = this.qScale;
    if (!p || !s) return;
    const { ctx } = this;
    const z = this.cam.scale;
    const narrow = this.width < 640;
    ctx.save();
    ctx.globalAlpha = alpha;

    const x0 = xForChange(0, s, p);
    const yMid = clamp(yForRatio(s.midRatio, s, p), p.y, p.y + p.h);
    const yHot = yForRatio(0.25, s, p);

    // quadrant tints
    ctx.fillStyle = 'rgba(0,235,0,0.03)';
    ctx.fillRect(x0, p.y, p.x + p.w - x0, yMid - p.y);
    ctx.fillStyle = 'rgba(230,0,0,0.035)';
    ctx.fillRect(p.x, p.y, x0 - p.x, yMid - p.y);
    ctx.fillStyle = 'rgba(255,255,255,0.012)';
    ctx.fillRect(p.x, yMid, p.w, p.y + p.h - yMid);
    // accumulation band (flat price, heavy volume)
    const band = p.w * 0.07;
    ctx.fillStyle = rgba(NEON, 0.045);
    ctx.fillRect(x0 - band, p.y, band * 2, yMid - p.y);

    // grid + ticks
    ctx.lineWidth = 1 / z;
    ctx.font = `500 ${narrow ? 9 : 11}px ${CANVAS_FONT}`;
    ctx.fillStyle = 'rgba(203,213,225,0.55)';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    const xTicks = [-100, -50, -25, -10, -5, -2, -1, 1, 2, 5, 10, 25, 50, 100].filter((v) => Math.abs(v) <= s.maxAbs * 1.02);
    const xStep = narrow && xTicks.length > 8 ? 2 : 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    xTicks.forEach((v, i) => {
      const x = xForChange(v, s, p);
      ctx.beginPath();
      ctx.moveTo(x, p.y);
      ctx.lineTo(x, p.y + p.h);
      ctx.stroke();
      if (i % xStep === 0) ctx.fillText(`${v > 0 ? '+' : ''}${v}%`, x, p.y + p.h + 6);
    });
    ctx.fillText('0%', x0, p.y + p.h + 6);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const v of [0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3]) {
      const lv = Math.log10(v);
      if (lv < s.yMinLog || lv > s.yMaxLog) continue;
      const y = yForRatio(v, s, p);
      ctx.beginPath();
      ctx.moveTo(p.x, y);
      ctx.lineTo(p.x + p.w, y);
      ctx.stroke();
      ctx.fillText(`${v * 100 >= 1 ? (v * 100).toFixed(0) : (v * 100).toFixed(1)}%`, p.x - 6, y);
    }

    // main axes
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2 / z;
    ctx.beginPath();
    ctx.moveTo(x0, p.y);
    ctx.lineTo(x0, p.y + p.h);
    ctx.moveTo(p.x, yMid);
    ctx.lineTo(p.x + p.w, yMid);
    ctx.stroke();

    // hot threshold. The «accumulation / volume anomaly» caption names the zone above this line,
    // so it rides on the line (see below) and the line's own label goes under it.
    const fs = clamp(p.w / 46, 10, 17);
    const padIn = 12;
    const hotVisible = yHot > p.y && yHot < p.y + p.h;
    // is there room for the caption between the corner captions and the line? If not it goes under the line's label
    const topOnLine = hotVisible && yHot - 5 - fs > p.y + padIn + fs + 4;
    if (hotVisible) {
      ctx.setLineDash([6 / z, 6 / z]);
      ctx.strokeStyle = rgba(NEON, 0.45);
      ctx.beginPath();
      ctx.moveTo(p.x, yHot);
      ctx.lineTo(p.x + p.w, yHot);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = rgba(NEON, 0.75);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${narrow ? 9 : 10}px ${CANVAS_FONT}`;
      fillTextAuto(ctx, t('quad.hot'), p.x + 6, yHot + 4);
    }

    // quadrant captions
    ctx.font = `600 ${fs}px ${CANVAS_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    // long translations (de/fr) are squeezed rather than allowed to collide in the middle
    const half = Math.max(40, (p.w / 2) - padIn * 2);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    fillTextAuto(ctx, t('quad.tl'), p.x + padIn, p.y + padIn, half);
    ctx.textAlign = 'right';
    fillTextAuto(ctx, t('quad.tr'), p.x + p.w - padIn, p.y + padIn, half);
    ctx.textBaseline = 'bottom';
    fillTextAuto(ctx, t('quad.br'), p.x + p.w - padIn, p.y + p.h - padIn, half);
    ctx.textAlign = 'left';
    fillTextAuto(ctx, t('quad.bl'), p.x + padIn, p.y + p.h - padIn, half);
    ctx.textAlign = 'center';
    ctx.fillStyle = rgba(NEON, 0.22);
    if (topOnLine) {
      ctx.textBaseline = 'bottom';
      fillTextAuto(ctx, t('quad.top'), x0, yHot - 5, p.w - padIn * 2);
    } else {
      // line near the top: under its label; line off the scale: the old place under the corner captions
      ctx.textBaseline = 'top';
      fillTextAuto(ctx, t('quad.top'), x0, hotVisible ? yHot + 20 : p.y + padIn + fs * 1.8, p.w - padIn * 2);
    }

    // axis titles
    ctx.fillStyle = 'rgba(203,213,225,0.5)';
    ctx.font = `600 ${narrow ? 10 : 11}px ${CANVAS_FONT}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    fillTextAuto(ctx, t('quad.xAxis', { tf: TF_LABEL[this.opts.tf] }), p.x + p.w, p.y + p.h + (narrow ? 18 : 22));
    if (narrow) {
      // phones: no room beside the tick labels for a vertical title, it goes above the plot
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      fillTextAuto(ctx, t('quad.yAxis').replace('→', '↑'), p.x - 28, p.y - 8);
    } else {
      ctx.save();
      ctx.translate(p.x - 48, p.y);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'right';
      fillTextAuto(ctx, t('quad.yAxis'), 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // input

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w < 1 || h < 1) return;
    const prevW = this.width;
    const prevH = this.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.width = w;
    this.height = h;
    if (prevW < 1) {
      // first real size: scatter everything into view
      const s = this.safeRect();
      for (const n of this.nodes.values()) {
        n.x = s.x + Math.random() * s.w;
        n.y = s.y + Math.random() * s.h;
      }
    } else if (prevW !== w || prevH !== h) {
      const dx = (w - prevW) / 2;
      const dy = (h - prevH) / 2;
      for (const n of this.nodes.values()) {
        n.x += dx;
        n.y += dy;
      }
      this.setCamTarget(clampCamera(this.camTarget, w, h), true);
    }
    this.layoutDirty = true;
  }

  private local(e: MouseEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private world(p: { x: number; y: number }): { x: number; y: number } {
    return toWorld(this.cam, p.x, p.y);
  }

  /** bubble under a screen point; finger slack stays the same number of screen pixels at any zoom */
  private hitAt(p: { x: number; y: number }, slack = 0): BubbleNode | null {
    const w = this.world(p);
    return this.hitTest(w.x, w.y, slack / this.cam.scale);
  }

  private twoFingers(): { mid: { x: number; y: number }; dist: number } | null {
    const pts = [...this.touches.values()];
    if (pts.length < 2) return null;
    const [a, b] = pts;
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  /** tap / click on empty space twice → zoom in there, or back out when already zoomed */
  private toggleZoomAt(p: { x: number; y: number }): void {
    if (this.zoomed) this.resetZoom();
    else this.setCamTarget(zoomAt(this.camTarget, TAP_ZOOM, p.x, p.y, this.width, this.height));
  }

  private onWheel = (e: WheelEvent): void => {
    if (!this.opts.active) return;
    e.preventDefault(); // also stops ctrl+wheel / trackpad pinch from zooming the whole page
    const p = this.local(e);
    this.setCamTarget(zoomAt(this.camTarget, wheelFactor(e.deltaY, e.deltaMode, e.ctrlKey), p.x, p.y, this.width, this.height));
  };

  private onDblClick = (e: MouseEvent): void => {
    const p = this.local(e);
    if (!this.hitAt(p)) this.toggleZoomAt(p);
  };

  /**
   * Exact hit first (top-most bubble). For fingers, small bubbles get an enlarged target:
   * anything whose edge is within `slack` px counts, the nearest edge wins.
   */
  private hitTest(x: number, y: number, slack = 0): BubbleNode | null {
    for (let i = this.drawOrder.length - 1; i >= 0; i--) {
      const n = this.drawOrder[i];
      if (!n.alive) continue;
      const dx = x - n.x;
      const dy = y - n.y;
      if (dx * dx + dy * dy <= n.r * n.r) return n;
    }
    if (slack <= 0) return null;
    let best: BubbleNode | null = null;
    let bestGap = slack;
    for (const n of this.drawOrder) {
      if (!n.alive) continue;
      const gap = Math.hypot(x - n.x, y - n.y) - n.r;
      if (gap < bestGap) {
        bestGap = gap;
        best = n;
      }
    }
    return best;
  }

  private setHover(node: BubbleNode | null, p: { x: number; y: number }): void {
    const id = node?.coin.id ?? null;
    if (id !== this.hoverId) {
      this.hoverId = id;
      this.canvas.style.cursor = id ? 'pointer' : 'default';
    }
    this.cb.onHover(node?.coin ?? null, p.x, p.y);
  }

  private onDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = this.local(e);
    if (e.pointerType !== 'mouse') {
      this.touches.set(e.pointerId, p);
      const two = this.twoFingers();
      if (two) {
        // second finger: whatever the first one was doing becomes a pinch
        this.drag = null;
        this.pan = null;
        this.cb.onHover(null, 0, 0);
        this.canvas.setPointerCapture(e.pointerId);
        this.setCamTarget(this.cam, true);
        this.pinchState = { start: this.cam, mid: two.mid, dist: two.dist };
        return;
      }
    }
    if (this.drag || this.pan || this.pinchState) return; // one gesture at a time
    // ~44px finger target (Apple HIG): up to 16px of tolerance around small bubbles
    const hit = this.hitAt(p, e.pointerType === 'mouse' ? 0 : 16);
    this.canvas.setPointerCapture(e.pointerId);
    if (!hit) {
      this.pan = { pointerId: e.pointerId, startX: p.x, startY: p.y, lastX: p.x, lastY: p.y, moved: false };
      return;
    }
    const w = this.world(p);
    this.drag = {
      id: hit.coin.id,
      pointerId: e.pointerId,
      startX: p.x,
      startY: p.y,
      offX: hit.x - w.x,
      offY: hit.y - w.y,
      moved: false,
      lastX: p.x,
      lastY: p.y,
      lastT: performance.now(),
      vx: 0,
      vy: 0,
    };
  };

  private onMove = (e: PointerEvent): void => {
    const p = this.local(e);
    if (this.touches.has(e.pointerId)) this.touches.set(e.pointerId, p);
    const pz = this.pinchState;
    if (pz) {
      const two = this.twoFingers();
      if (two) this.setCamTarget(pinch(pz.start, pz.mid, pz.dist, two.mid, two.dist, this.width, this.height), true);
      return;
    }
    const pan = this.pan;
    if (pan && e.pointerId === pan.pointerId) {
      if (!pan.moved && Math.hypot(p.x - pan.startX, p.y - pan.startY) > (e.pointerType === 'mouse' ? 4 : 8)) pan.moved = true;
      if (pan.moved && this.zoomed) {
        this.setCamTarget(panBy(this.camTarget, p.x - pan.lastX, p.y - pan.lastY, this.width, this.height), true);
        this.canvas.style.cursor = 'grabbing';
      }
      pan.lastX = p.x;
      pan.lastY = p.y;
      return;
    }
    const d = this.drag;
    if (d && e.pointerId === d.pointerId) {
      if (!d.moved && Math.hypot(p.x - d.startX, p.y - d.startY) > (e.pointerType === 'mouse' ? 4 : 8)) {
        d.moved = true;
        this.cb.onHover(null, p.x, p.y);
        this.canvas.style.cursor = 'grabbing';
      }
      if (d.moved) {
        const n = this.nodes.get(d.id);
        const now = performance.now();
        const frames = Math.max(0.5, (now - d.lastT) / 16.667);
        // velocity in world units, so a throw feels the same at any zoom
        const k = 0.5 / this.cam.scale;
        d.vx = d.vx * 0.5 + ((p.x - d.lastX) / frames) * k;
        d.vy = d.vy * 0.5 + ((p.y - d.lastY) / frames) * k;
        d.lastX = p.x;
        d.lastY = p.y;
        d.lastT = now;
        if (n?.alive) {
          const w = this.world(p);
          n.x = w.x + d.offX;
          n.y = w.y + d.offY;
        }
      }
      return;
    }
    if (e.pointerType === 'mouse') this.setHover(this.hitAt(p), p);
  };

  private onUp = (e: PointerEvent): void => {
    this.touches.delete(e.pointerId);
    if (this.pinchState) {
      // the remaining finger does nothing until it is lifted too
      if (this.touches.size === 0) this.pinchState = null;
      return;
    }
    const pan = this.pan;
    if (pan && e.pointerId === pan.pointerId) {
      this.pan = null;
      this.canvas.style.cursor = 'default';
      // touch double tap; mouse uses the native dblclick
      if (!pan.moved && e.type === 'pointerup' && e.pointerType !== 'mouse') {
        const now = performance.now();
        const lt = this.lastTap;
        if (now - lt.t < 320 && Math.hypot(pan.startX - lt.x, pan.startY - lt.y) < 40) {
          this.lastTap = { t: 0, x: 0, y: 0 };
          this.toggleZoomAt({ x: pan.startX, y: pan.startY });
        } else {
          this.lastTap = { t: now, x: pan.startX, y: pan.startY };
        }
      }
      return;
    }
    const d = this.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    this.drag = null;
    const n = this.nodes.get(d.id);
    if (!d.moved) {
      if (e.type === 'pointerup' && n?.alive) {
        if (e.pointerType !== 'mouse') navigator.vibrate?.(8); // light haptic tick on Android
        this.cb.onSelect(n.coin);
      }
    } else if (n) {
      // release = throw: keep the hand's momentum, then the drift field takes over again
      const sp = Math.hypot(d.vx, d.vy);
      const k = sp > MAX_THROW ? MAX_THROW / sp : 1;
      n.vx = d.vx * k;
      n.vy = d.vy * k;
    }
    if (e.pointerType === 'mouse') {
      const p = this.local(e);
      this.hoverId = null;
      this.setHover(this.hitAt(p), p);
    } else {
      this.cb.onHover(null, 0, 0);
    }
  };

  private onLeave = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse' || this.drag || this.pan) return;
    this.setHover(null, this.local(e));
  };
}
