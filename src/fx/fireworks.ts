/**
 * Full-screen celebration over the interface: a burst at the bubble, rockets that open across the screen,
 * a shower of gold coins. Everything is timed from one plan, so the sound can follow it.
 * The loop runs only while something is on screen.
 */
export interface Shot {
  /** ms from the start: launch and burst */
  launch: number;
  burst: number;
  /** 0..1 of the screen */
  tx: number;
  ty: number;
  kind: 'peony' | 'ring' | 'willow';
  color: string;
  size: number;
}

export interface ShowPlan {
  shots: Shot[];
  /** ms */
  duration: number;
}

const GOLD = ['255,214,102', '255,184,46', '255,240,190'];
const PARTY = ['255,214,102', '110,235,150', '120,190,255', '255,130,170', '190,150,255', '255,240,190'];

/** the bigger the move, the more rockets (6 at +2%, up to 12) */
export function planShow(pct: number, rnd: () => number = Math.random): ShowPlan {
  const n = Math.round(6 + Math.min(6, Math.max(0, pct - 2)));
  const shots: Shot[] = [];
  const kinds: Shot['kind'][] = ['peony', 'ring', 'willow'];
  for (let i = 0; i < n; i++) {
    const launch = 260 + i * (2100 / n) + rnd() * 90;
    shots.push({
      launch,
      burst: launch + 620 + rnd() * 160,
      // left and right in turn, so the whole width takes part
      tx: (i % 2 ? 0.56 : 0.08) + rnd() * 0.36,
      ty: 0.12 + rnd() * 0.36,
      kind: kinds[i % 3],
      color: PARTY[Math.floor(rnd() * PARTY.length)],
      size: 0.9 + rnd() * 0.45,
    });
  }
  // the finale: three at once
  for (const [tx, ty] of [[0.5, 0.2], [0.22, 0.34], [0.78, 0.34]]) {
    shots.push({ launch: 2350, burst: 3080 + Math.abs(tx - 0.5) * 260, tx, ty, kind: tx === 0.5 ? 'willow' : 'peony', color: tx === 0.5 ? GOLD[0] : PARTY[Math.floor(rnd() * PARTY.length)], size: 1.35 });
  }
  return { shots, duration: 5600 };
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** seconds */
  age: number;
  life: number;
  color: string;
  w: number;
  drag: number;
  gravity: number;
}

interface CoinBit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  r: number;
  spin: number;
  spinV: number;
}

interface Ring {
  x: number;
  y: number;
  age: number;
  life: number;
  max: number;
  color: string;
}

interface Pending {
  at: number;
  run: () => void;
}

const TAU = Math.PI * 2;

export class Fireworks {
  private readonly ctx: CanvasRenderingContext2D;
  private sparks: Spark[] = [];
  private coins: CoinBit[] = [];
  private rings: Ring[] = [];
  private pending: Pending[] = [];
  private glows = new Map<string, HTMLCanvasElement>();
  private coinFace: HTMLCanvasElement | null = null;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private dimUntil = 0;
  private dim = 0;
  private w = 0;
  private h = 0;
  /** fewer particles on small screens */
  private q = 1;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** `at`: the bubble that burst, CSS px */
  celebrate(at: { x: number; y: number; r: number }, plan: ShowPlan, logo: HTMLImageElement | null): void {
    this.fit();
    this.coinFace = this.makeCoin(logo);
    this.dimUntil = this.clock + plan.duration - 1400;
    this.boom(at.x, at.y, at.r);
    for (const s of plan.shots) {
      this.pending.push({ at: this.clock + s.launch, run: () => this.rocket(at, s) });
    }
    // coins rain while the rockets fly
    const drops = Math.round(46 * this.q);
    for (let i = 0; i < drops; i++) {
      this.pending.push({
        at: this.clock + 700 + (i / drops) * 2300,
        run: () => this.coin(Math.random() * this.w, -30, (Math.random() - 0.5) * 60, 60 + Math.random() * 120),
      });
    }
    this.start();
  }

  /** a fall: one quiet wave, no fireworks */
  wave(at: { x: number; y: number; r: number }, color: string): void {
    this.fit();
    for (let i = 0; i < 3; i++) {
      this.pending.push({
        at: this.clock + i * 260,
        run: () => this.rings.push({ x: at.x, y: at.y, age: 0, life: 1.7, max: at.r + Math.max(this.w, this.h) * 0.42, color }),
      });
    }
    this.start();
  }

  private fit(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // soft light needs no retina resolution, and a full-screen canvas is expensive to fill
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.q = Math.min(1, Math.max(0.5, (w * h) / 1_000_000));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
  }

  private start(): void {
    if (this.raf) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  private boom(x: number, y: number, r: number): void {
    for (let i = 0; i < 2; i++) this.rings.push({ x, y, age: -i * 0.12, life: 0.9, max: r + 260 + i * 160, color: i ? GOLD[2] : GOLD[0] });
    this.burst(x, y, Math.round(190 * this.q), 760 + r * 1.5, () => GOLD[Math.floor(Math.random() * 3)], 1.5, 2.4);
    const n = Math.round(26 * this.q);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const v = 420 + Math.random() * 480;
      this.coin(x, y, Math.cos(a) * v, Math.sin(a) * v);
    }
  }

  private rocket(from: { x: number; y: number }, s: Shot): void {
    const flight = (s.burst - s.launch) / 1000;
    const tx = s.tx * this.w;
    const ty = s.ty * this.h;
    // half of them rise from the bubble's side of the screen, the others from the bottom edge
    const x0 = s.kind === 'ring' ? from.x : tx + (Math.random() - 0.5) * this.w * 0.12;
    const y0 = s.kind === 'ring' ? from.y : this.h + 10;
    const steps = Math.round(flight * 150);
    for (let i = 0; i < steps; i++) {
      const k = i / steps;
      const e = 1 - (1 - k) * (1 - k);
      this.pending.push({
        at: this.clock + k * flight * 1000,
        run: () =>
          this.sparks.push({
            x: x0 + (tx - x0) * e + (Math.random() - 0.5) * 3,
            y: y0 + (ty - y0) * e,
            vx: (Math.random() - 0.5) * 34,
            vy: 30 + Math.random() * 30,
            age: 0,
            life: 0.32 + Math.random() * 0.2,
            color: GOLD[2],
            w: 1.5 + Math.random() * 1.2,
            drag: 2,
            gravity: 60,
          }),
      });
    }
    this.pending.push({ at: this.clock + flight * 1000, run: () => this.shell(tx, ty, s) });
  }

  private shell(x: number, y: number, s: Shot): void {
    const v = Math.min(this.w, this.h) * 0.52 * s.size + 120;
    this.rings.push({ x, y, age: 0, life: 0.5, max: 110 * s.size, color: s.color });
    if (s.kind === 'ring') {
      const n = Math.round(72 * this.q);
      const tilt = Math.random() * Math.PI;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const ex = Math.cos(a) * v * 0.8;
        const ey = Math.sin(a) * v * 0.38;
        this.sparks.push(this.spark(x, y, ex * Math.cos(tilt) - ey * Math.sin(tilt), ex * Math.sin(tilt) + ey * Math.cos(tilt), s.color, 1.5, 2.1));
      }
      this.burst(x, y, Math.round(40 * this.q), v * 0.45, () => GOLD[2], 1.1, 2.4);
    } else if (s.kind === 'willow') {
      this.burst(x, y, Math.round(130 * this.q), v * 0.9, () => GOLD[Math.floor(Math.random() * 3)], 2.5, 1.7);
    } else {
      this.burst(x, y, Math.round(125 * this.q), v, () => (Math.random() < 0.2 ? GOLD[2] : s.color), 1.6, 2.3);
    }
  }

  private spark(x: number, y: number, vx: number, vy: number, color: string, life: number, drag: number): Spark {
    return { x, y, vx, vy, age: 0, life: life * (0.75 + Math.random() * 0.5), color, w: 1.9 + Math.random() * 1.5, drag, gravity: 130 };
  }

  private burst(x: number, y: number, n: number, speed: number, color: () => string, life: number, drag: number): void {
    for (let i = 0; i < n; i++) {
      // a ball seen from the side: most sparks near the rim, some towards the viewer
      const a = Math.random() * TAU;
      const v = speed * Math.sqrt(0.12 + 0.88 * Math.random());
      this.sparks.push(this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v, color(), life, drag));
    }
  }

  private coin(x: number, y: number, vx: number, vy: number): void {
    this.coins.push({ x, y, vx, vy, age: 0, life: 3.4, r: 9 + Math.random() * 9, spin: Math.random() * TAU, spinV: 5 + Math.random() * 8 });
  }

  private glow(color: string): HTMLCanvasElement {
    let c = this.glows.get(color);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = 32;
      const g2 = c.getContext('2d')!;
      const g = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.2, `rgba(${color},0.9)`);
      g.addColorStop(0.5, `rgba(${color},0.25)`);
      g.addColorStop(1, `rgba(${color},0)`);
      g2.fillStyle = g;
      g2.fillRect(0, 0, 32, 32);
      this.glows.set(color, c);
    }
    return c;
  }

  /** a gold coin with the logo of the coin that jumped */
  private makeCoin(logo: HTMLImageElement | null): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    const g = x.createLinearGradient(8, 4, 56, 60);
    g.addColorStop(0, '#fff1b8');
    g.addColorStop(0.45, '#f5b52e');
    g.addColorStop(1, '#b87408');
    x.fillStyle = g;
    x.beginPath();
    x.arc(32, 32, 31, 0, TAU);
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = 'rgba(120,70,0,0.55)';
    x.beginPath();
    x.arc(32, 32, 24.5, 0, TAU);
    x.stroke();
    if (logo) {
      x.save();
      x.beginPath();
      x.arc(32, 32, 20, 0, TAU);
      x.clip();
      x.globalAlpha = 0.92;
      x.drawImage(logo, 12, 12, 40, 40);
      x.restore();
    }
    return c;
  }

  private frame = (t: number): void => {
    const ms = this.last ? Math.min(50, t - this.last) : 16.7;
    this.last = t;
    this.clock += ms;
    const dt = ms / 1000;
    const { ctx, w, h } = this;

    if (this.pending.length) {
      const due = this.pending.filter((p) => p.at <= this.clock);
      if (due.length) {
        this.pending = this.pending.filter((p) => p.at > this.clock);
        for (const p of due) p.run();
      }
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);

    // the screen dims a little so the lights stand out
    this.dim += ((this.clock < this.dimUntil ? 0.5 : 0) - this.dim) * Math.min(1, dt * 3.2);
    if (this.dim > 0.004) {
      ctx.fillStyle = `rgba(6,6,10,${this.dim.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.globalCompositeOperation = 'lighter';
    this.rings = this.rings.filter((r) => (r.age += dt) < r.life);
    for (const r of this.rings) {
      if (r.age <= 0) continue;
      const k = r.age / r.life;
      const e = 1 - Math.pow(1 - k, 3);
      const fade = (1 - k) * (1 - k);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.max * e, 0, TAU);
      // a wide faint line under a thin bright one reads as a soft wave
      ctx.lineWidth = 26 * (1 - k) + 2;
      ctx.strokeStyle = `rgba(${r.color},${(0.16 * fade).toFixed(3)})`;
      ctx.stroke();
      ctx.lineWidth = 3 * (1 - k) + 0.5;
      ctx.strokeStyle = `rgba(${r.color},${(0.7 * fade).toFixed(3)})`;
      ctx.stroke();
    }

    let n = 0;
    ctx.lineCap = 'round';
    for (const p of this.sparks) {
      p.age += dt;
      if (p.age >= p.life) continue;
      const f = Math.exp(-p.drag * dt);
      p.vx *= f;
      p.vy = p.vy * f + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const left = 1 - p.age / p.life;
      // sparks twinkle as they die, never the whole screen at once
      const a = left > 0.35 ? 1 : (left / 0.35) * (0.6 + 0.4 * Math.sin(p.age * 40 + p.x));
      ctx.globalAlpha = Math.max(0, a) * 0.8;
      ctx.strokeStyle = `rgb(${p.color})`;
      ctx.lineWidth = p.w * (0.4 + 0.6 * left);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.075, p.y - p.vy * 0.075);
      ctx.stroke();
      const s = p.w * 7.5 * (0.5 + 0.5 * left);
      ctx.drawImage(this.glow(p.color), p.x - s / 2, p.y - s / 2, s, s);
      this.sparks[n++] = p;
    }
    this.sparks.length = n;

    ctx.globalCompositeOperation = 'source-over';
    n = 0;
    for (const c of this.coins) {
      c.age += dt;
      if (c.age >= c.life || c.y > h + 40) continue;
      c.vy += 620 * dt;
      c.vx *= Math.exp(-0.5 * dt);
      c.vy *= Math.exp(-0.9 * dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.spin += c.spinV * dt;
      const flat = Math.cos(c.spin);
      ctx.globalAlpha = Math.min(1, (c.life - c.age) * 2);
      const rx = Math.max(1.2, Math.abs(flat) * c.r);
      if (this.coinFace) ctx.drawImage(this.coinFace, c.x - rx, c.y - c.r, rx * 2, c.r * 2);
      this.coins[n++] = c;
    }
    this.coins.length = n;
    ctx.globalAlpha = 1;

    if (this.pending.length || this.sparks.length || this.coins.length || this.rings.length || this.dim > 0.004) {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      ctx.clearRect(0, 0, w, h);
      this.raf = 0;
      this.dim = 0;
    }
  };
}
