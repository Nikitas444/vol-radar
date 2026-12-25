import type { Coin, Timeframe } from '../types/market';

/** a sharp move worth showing: this much within the window */
export const MOVE_PCT = 2;
export const MOVE_WINDOW_MS = 5 * 60_000;
const SAMPLE_MS = 5000;
const COOLDOWN_MS = 10 * 60_000;

/** the snapshot coin moved to a newer price: every period's change and the market cap follow it */
export function applyLive(coin: Coin, price: number | undefined): Coin {
  if (!price || !(coin.price > 0)) return coin;
  const k = price / coin.price;
  if (Math.abs(k - 1) < 1e-6) return coin;
  const change = {} as Record<Timeframe, number | null>;
  for (const tf of Object.keys(coin.change) as Timeframe[]) {
    const c = coin.change[tf];
    change[tf] = c === null ? null : ((1 + c / 100) * k - 1) * 100;
  }
  return { ...coin, price, marketCap: coin.marketCap * k, change };
}

/** Finds moves of ≥ 2% within five minutes. One odd trade is not a move: the next price has to confirm it. */
export class MoveDetector {
  private readonly hist = new Map<string, { t: number; p: number }[]>();
  private readonly pending = new Map<string, number>();
  private readonly quietUntil = new Map<string, number>();

  push(id: string, price: number, now: number): number | null {
    let h = this.hist.get(id);
    if (!h) this.hist.set(id, (h = []));
    while (h.length && now - h[0].t > MOVE_WINDOW_MS) h.shift();
    let lo = price;
    let hi = price;
    for (const s of h) {
      if (s.p < lo) lo = s.p;
      if (s.p > hi) hi = s.p;
    }
    const up = (price / lo - 1) * 100;
    const down = (price / hi - 1) * 100;
    const pct = up >= -down ? up : down;
    const quiet = now < (this.quietUntil.get(id) ?? 0);
    if (quiet || Math.abs(pct) < MOVE_PCT) {
      // only calm prices are remembered: an odd trade in the history would turn the way back into a «move»
      if (!h.length || now - h[h.length - 1].t >= SAMPLE_MS) h.push({ t: now, p: price });
      this.pending.delete(id);
      return null;
    }
    const dir = Math.sign(pct);
    if (this.pending.get(id) !== dir) {
      this.pending.set(id, dir);
      return null;
    }
    this.pending.delete(id);
    this.quietUntil.set(id, now + COOLDOWN_MS);
    // the next move is measured from here
    this.hist.set(id, [{ t: now, p: price }]);
    return pct;
  }

  clear(): void {
    this.hist.clear();
    this.pending.clear();
  }
}

/** silence between two fireworks, ms; falls (a quiet wave) do not wait for it */
export const FIREWORKS_PAUSE_MS = 60_000;

export interface QueuedMove {
  id: string;
  pct: number;
  at: number;
}

/** What to show next and what keeps waiting. The biggest goes first; a rise outlives the pause, a fall is news for 45 s. */
export function nextMove(queue: QueuedMove[], now: number, fireworksFrom: number): { move: QueuedMove | null; rest: QueuedMove[] } {
  const rest = queue.filter((m) => now - m.at < (m.pct > 0 ? FIREWORKS_PAUSE_MS + 15_000 : 45_000));
  let move: QueuedMove | null = null;
  for (const m of rest) {
    if (m.pct > 0 && now < fireworksFrom) continue;
    if (!move || Math.abs(m.pct) > Math.abs(move.pct)) move = m;
  }
  return { move, rest: rest.filter((m) => m !== move) };
}

export interface LiveCallbacks {
  /** a noticeable step of the price: the bubble glimmers */
  onTick?: (coinId: string, dir: 1 | -1) => void;
  onMove?: (coinId: string, pct: number) => void;
}

/** Binance prices matched to our coins. Tickers collide (LIT, XMR…), so a pair counts only if its price agrees. */
export class LiveStore {
  readonly prices = new Map<string, number>();
  private readonly bySymbol = new Map<string, Coin>();
  private readonly trusted = new Set<string>();
  private readonly pulsed = new Map<string, { p: number; t: number }>();
  private readonly detector = new MoveDetector();
  /** Binance quotes in USDT, the snapshot is in dollars */
  private usdt = 1;

  constructor(private readonly cb: LiveCallbacks) {}

  setCoins(coins: Coin[]): void {
    this.bySymbol.clear();
    for (const c of coins) {
      if (c.symbol === 'USDT' && c.price > 0.95 && c.price < 1.05) this.usdt = c.price;
      if (!c.isStable && !this.bySymbol.has(c.symbol)) this.bySymbol.set(c.symbol, c); // sorted by rank: the bigger coin owns the ticker
    }
  }

  get symbols(): string[] {
    return [...this.bySymbol.keys()].filter((s) => /^[A-Z0-9]+$/.test(s));
  }

  ingest(pair: string, raw: number, now: number): void {
    if (!pair.endsWith('USDT') || !(raw > 0)) return;
    const coin = this.bySymbol.get(pair.slice(0, -4));
    if (!coin || !(coin.price > 0)) return;
    const price = raw * this.usdt;
    const off = Math.abs(price / coin.price - 1);
    // the first match must be close; after that the coin may run away from the snapshot, but not into another coin
    if (off > (this.trusted.has(coin.id) ? 0.4 : 0.03)) return;
    this.trusted.add(coin.id);
    this.prices.set(coin.id, price);
    const last = this.pulsed.get(coin.id);
    if (!last) this.pulsed.set(coin.id, { p: price, t: now });
    else if (Math.abs(price / last.p - 1) >= 0.0007 && now - last.t >= 4000) {
      this.cb.onTick?.(coin.id, price > last.p ? 1 : -1);
      this.pulsed.set(coin.id, { p: price, t: now });
    }
    const pct = this.detector.push(coin.id, price, now);
    if (pct !== null) this.cb.onMove?.(coin.id, pct);
  }

  /** connection closed: old prices must not cover newer snapshots */
  reset(): void {
    this.prices.clear();
    this.pulsed.clear();
  }
}

const WS_URL = 'wss://data-stream.binance.vision/ws/!miniTicker@arr';
const REST_URL = 'https://data-api.binance.vision/api/v3/ticker/price';
const POLL_MS = 10_000;

/**
 * Prices straight from Binance's public market-data hosts into the browser; our own API and the CoinGecko
 * quota are not involved. Computers get the one-second stream; phones and data savers (and anyone whose
 * network blocks the stream) ask for just their coins every 10 s, about 1 MB an hour. Closed in hidden tabs.
 */
export class LiveConnection {
  private ws: WebSocket | null = null;
  private timer = 0;
  private fails = 0;
  private running = false;
  private known: Set<string> | null = null;
  private abort: AbortController | null = null;

  constructor(
    private readonly store: LiveStore,
    private readonly onState: (on: boolean) => void,
    private readonly light: boolean,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    if (this.light) void this.poll();
    else this.open();
  }

  stop(): void {
    this.running = false;
    window.clearTimeout(this.timer);
    this.abort?.abort();
    const ws = this.ws;
    this.ws = null;
    ws?.close();
    this.store.reset();
    this.onState(false);
  }

  private open(): void {
    const ws = new WebSocket(WS_URL);
    this.ws = ws;
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      let list: unknown;
      try {
        list = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (!Array.isArray(list)) return;
      this.fails = 0;
      this.onState(true);
      const now = Date.now();
      for (const x of list as { s?: unknown; c?: unknown }[]) this.store.ingest(String(x.s), Number(x.c), now);
    };
    ws.onclose = () => {
      if (this.ws !== ws || !this.running) return;
      this.ws = null;
      this.onState(false);
      this.store.reset();
      this.fails++;
      this.timer = window.setTimeout(() => (this.fails >= 3 ? void this.poll() : this.open()), 2000 * this.fails);
    };
  }

  private async poll(): Promise<void> {
    if (!this.running) return;
    let next = POLL_MS;
    try {
      const wanted = this.known && this.store.symbols.map((s) => `${s}USDT`).filter((s) => this.known!.has(s));
      const url = wanted?.length ? `${REST_URL}?symbols=${encodeURIComponent(JSON.stringify(wanted))}` : REST_URL;
      this.abort = new AbortController();
      const res = await fetch(url, { signal: this.abort.signal });
      if (!res.ok) throw new Error(String(res.status));
      const list = (await res.json()) as { symbol?: unknown; price?: unknown }[];
      if (!this.running || !Array.isArray(list)) return;
      this.known ??= new Set(list.map((x) => String(x.symbol)));
      const now = Date.now();
      for (const x of list) this.store.ingest(String(x.symbol), Number(x.price), now);
      this.fails = 0;
      this.onState(true);
    } catch {
      if (!this.running) return;
      this.fails++;
      this.known = null; // a delisted pair fails the whole request: read the list again
      this.onState(false);
      this.store.reset();
      next = Math.min(5 * 60_000, POLL_MS * 2 ** this.fails);
    }
    this.timer = window.setTimeout(() => void this.poll(), next);
  }
}
