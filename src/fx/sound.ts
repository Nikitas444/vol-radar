import type { ShowPlan } from './fireworks';

/**
 * Sounds made on the spot with Web Audio: no files to download, no licences. Bells climbing a major
 * pentatonic (the slot-machine win), soft booms on every burst of the plan, coins tinkling at the end.
 * Browsers stay silent until the visitor has touched the page once.
 */
class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private wet: ConvolverNode | null = null;
  private noise: AudioBuffer | null = null;

  /** call from a click / key press */
  unlock(): void {
    try {
      const c = this.ensure();
      if (c && c.state === 'suspended') void c.resume();
    } catch {
      /* no audio device */
    }
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof AudioContext === 'undefined') return null;
    const c = new AudioContext();
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.ratio.value = 8;
    limiter.connect(c.destination);
    this.out = c.createGain();
    this.out.gain.value = 0.32;
    this.out.connect(limiter);

    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // a hall: decaying noise as the impulse response
    const ir = c.createBuffer(2, Math.floor(c.sampleRate * 1.8), c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const x = ir.getChannelData(ch);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2);
    }
    this.wet = c.createConvolver();
    this.wet.buffer = ir;
    const wetGain = c.createGain();
    wetGain.gain.value = 0.35;
    this.wet.connect(wetGain).connect(this.out);
    return (this.ctx = c);
  }

  private ready(): AudioContext | null {
    return this.ctx && this.ctx.state === 'running' ? this.ctx : null;
  }

  private route(node: AudioNode, reverb = true, pan = 0): void {
    const p = this.ctx!.createStereoPanner();
    p.pan.value = pan;
    node.connect(p);
    p.connect(this.out!);
    if (reverb) p.connect(this.wet!);
  }

  private bell(freq: number, at: number, gain: number, len = 1.1, pan = 0): void {
    const c = this.ctx!;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    for (const [k, v] of [[1, 1], [2, 0.35], [2.76, 0.18], [5.4, 0.06]]) {
      const o = c.createOscillator();
      const og = c.createGain();
      o.frequency.value = freq * k;
      og.gain.value = v;
      o.connect(og).connect(g);
      o.start(at);
      o.stop(at + len + 0.05);
    }
    this.route(g, true, pan);
  }

  private hiss(at: number, len: number, type: BiquadFilterType, from: number, to: number, gain: number, pan = 0, attack = 0.005): void {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g);
    s.start(at, Math.random());
    s.stop(at + len + 0.05);
    this.route(g, true, pan);
  }

  private thump(at: number, gain: number, from = 130, to = 42, len = 0.55, pan = 0): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len * 0.6);
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g);
    o.start(at);
    o.stop(at + len + 0.05);
    this.route(g, false, pan);
  }

  /** the bubble swells: a rising breath of `ms` before the burst */
  charge(ms: number): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    const len = ms / 1000;
    this.hiss(t, len, 'bandpass', 300, 3600, 0.3, 0, len * 0.9);
    [523.25, 659.25, 783.99].forEach((f, i) => this.bell(f, t + (i * len) / 3, 0.1, 0.5));
  }

  win(plan: ShowPlan): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime + 0.01;
    this.thump(t, 0.9);
    this.hiss(t, 0.7, 'lowpass', 2600, 160, 0.7);
    // C major pentatonic, up and up, then the chord
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.bell(f, t + 0.1 + i * 0.085, 0.3, 1.2, -0.4 + i * 0.13));
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.bell(f, t + 0.82 + i * 0.012, 0.24, 2.2, (i - 1.5) * 0.3));
    for (const s of plan.shots) {
      const at = t + s.burst / 1000;
      const pan = (s.tx - 0.5) * 1.6;
      this.thump(at, 0.38 * s.size, 105, 38, 0.45, pan);
      this.hiss(at, 0.55, 'lowpass', 1800, 140, 0.34 * s.size, pan);
      this.hiss(at + 0.12, 0.7, 'highpass', 5200, 7800, 0.05, pan, 0.08); // crackle
    }
    // coins
    for (let i = 0; i < 26; i++) this.bell(2100 + Math.random() * 2300, t + 0.9 + i * 0.1 + Math.random() * 0.06, 0.05, 0.22, Math.random() * 1.6 - 0.8);
  }

  /** a sharp fall: two low notes, no drama */
  fall(): void {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime + 0.01;
    this.bell(440, t, 0.2, 1.1);
    this.bell(329.63, t + 0.2, 0.22, 1.5);
    this.thump(t + 0.2, 0.4, 90, 40, 0.7);
  }
}

export const sound = new Sound();
