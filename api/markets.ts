/**
 * GET /api/markets?page=1..3 — Vercel Serverless Function.
 *
 * Proxies CoinGecko's free public API (no key), 100 coins per page (ranks 1–300),
 * normalises the payload and lets the Vercel CDN absorb traffic: page 1 is cached
 * for 60 s, deeper pages for 180 s, so the upstream sees at most ~3 requests per
 * minute per region regardless of the number of visitors.
 *
 * Fallback chain: CoinGecko → warm in-memory copy → CoinPaprika → mock generator.
 * Optional: set COINGECKO_DEMO_KEY to use a free CoinGecko demo key (not required).
 */
import type {
  Coin,
  DataProvider,
  DataSource,
  MarketsResponse,
  Sentiment,
  SentimentLabel,
  Timeframe,
} from '../src/types/market';

export const PAGE_SIZE = 100;
export const MAX_PAGE = 3;
const TIMEFRAMES: Timeframe[] = ['15m', '30m', '1h', '6h', '12h', '24h', '7d', '14d', '30d', '1y'];
const SHORT: Timeframe[] = ['15m', '30m', '6h', '12h'];
export const CG_CHANGES = 'price_change_percentage=1h%2C24h%2C7d%2C14d%2C30d%2C1y';
const SPARK_POINTS = 84;
/** deeper pages change less and get less traffic — refresh them less often to spare the free upstream */
const memoryFreshMs = (page: number) => (page === 1 ? 45_000 : 150_000);
const MEMORY_STALE_MS = 20 * 60_000;
const UPSTREAM_TIMEOUT_MS = 6_000;
/**
 * Vercel kills the function at `maxDuration` (10 s, vercel.json) and the visitor gets a 504 — no
 * fallback, no mock. A request makes several upstream calls in a row (CoinGecko → CoinPaprika →
 * Binance), so they share one time budget: each call may only use what is left of it.
 */
const REQUEST_BUDGET_MS = 8_000;
/** the primary call must leave room for the fallback provider / short-period enrichment */
const PRIMARY_TIMEOUT_MS = 4_500;
/** after a failed CoinPaprika / Binance call, don't retry (and wait for it) on every request */
const FAILURE_BACKOFF_MS = 60_000;

/** epoch ms by which the current request must have its upstream data */
export const requestDeadline = (): number => Date.now() + REQUEST_BUDGET_MS;

const cgUrl = (page: number) =>
  'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc' +
  `&per_page=${PAGE_SIZE}&page=${page}&sparkline=true&${CG_CHANGES}`;
const PAPRIKA_URL = 'https://api.coinpaprika.com/v1/tickers?quotes=USD';

const STABLES = new Set([
  'USDT', 'USDC', 'DAI', 'FDUSD', 'USDE', 'USDS', 'TUSD', 'PYUSD', 'USD1', 'USDD', 'FRAX', 'BUSD',
  'USDTB', 'RLUSD', 'GHO', 'USDX', 'EURC', 'BFUSD', 'USDF', 'USDG', 'LUSD', 'CRVUSD', 'USDB', 'USDY',
  'SUSDE', 'SUSDS', 'USD0', 'USDP', 'GUSD', 'EURS', 'USDL', 'DOLA', 'USR', 'USDA', 'AUSD', 'FRXUSD',
]);
/** pegged to gold or tokenized credit: they do not trade like coins and only take up a giant bubble */
const PEGGED_ASSETS = new Set(['XAUT', 'PAXG', 'KAU', 'KAG', 'XAUM', 'FIGR_HELOC']);

// ---------------------------------------------------------------------------
// helpers

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number): number {
  const u = Math.max(r(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

function downsample(series: number[], points: number): number[] {
  if (series.length <= points) return series;
  const out: number[] = [];
  const step = (series.length - 1) / (points - 1);
  for (let i = 0; i < points; i++) out.push(series[Math.round(i * step)]);
  return out;
}

/** Brownian bridge between start and end — plausible 7d shape when no history is available. */
function synthSparkline(seed: string, end: number, change7d: number | null, vol = 0.012): number[] {
  const r = rng(hashString(seed));
  const start = end / (1 + (change7d ?? 0) / 100);
  const walk: number[] = [0];
  for (let i = 1; i < SPARK_POINTS; i++) walk.push(walk[i - 1] + gauss(r) * vol);
  const last = walk[SPARK_POINTS - 1];
  return walk.map((w, i) => {
    const t = i / (SPARK_POINTS - 1);
    const base = start + (end - start) * t;
    return Math.max(base * (1 + (w - last * t)), end * 0.001);
  });
}

/** the call was skipped because the request budget ran out — says nothing about the upstream's health */
class BudgetError extends Error {}

export async function fetchJson(url: string, deadline?: number, maxMs = UPSTREAM_TIMEOUT_MS): Promise<unknown> {
  const timeout = deadline === undefined ? maxMs : Math.min(maxMs, deadline - Date.now());
  if (timeout < 200) throw new BudgetError(`${new URL(url).host}: no time left in the request budget`);
  const headers: Record<string, string> = { accept: 'application/json', 'user-agent': 'vol-radar/1.0' };
  const demoKey = process.env.COINGECKO_DEMO_KEY;
  if (demoKey && url.includes('coingecko.com')) headers['x-cg-demo-api-key'] = demoKey;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return res.json();
}

const jsonCache = new Map<string, { at: number; data: unknown }>();

/**
 * fetchJson with a per-instance memory cache: fresh for `ttlMs`, and on upstream failure (e.g. 429
 * from the free CoinGecko tier) the last good copy is served for up to 30 minutes.
 */
export async function fetchJsonCached(url: string, ttlMs: number, deadline?: number): Promise<unknown> {
  const hit = jsonCache.get(url);
  if (hit && Date.now() - hit.at < ttlMs) return hit.data;
  try {
    const data = await fetchJson(url, deadline);
    jsonCache.set(url, { at: Date.now(), data });
    if (jsonCache.size > 300) jsonCache.delete(jsonCache.keys().next().value as string);
    return data;
  } catch (err) {
    if (hit && Date.now() - hit.at < 30 * 60_000) return hit.data;
    throw err;
  }
}

/**
 * Tokenised treasuries, RWA notes and unknown stablecoins move like stables: tiny changes on every
 * timeframe. Treat them as stables so they don't dominate the map or trigger "hot" turnover.
 */
function isPeggedLike(symbol: string, change: Record<Timeframe, number | null>): boolean {
  if (STABLES.has(symbol) || PEGGED_ASSETS.has(symbol)) return true;
  const limits: Partial<Record<Timeframe, number>> = { '1h': 0.3, '24h': 0.6, '7d': 1.5, '30d': 2.5 };
  if (change['7d'] === null && change['30d'] === null) return false;
  return (Object.keys(limits) as Timeframe[]).every((tf) => change[tf] === null || Math.abs(change[tf] as number) <= (limits[tf] as number));
}

// ---------------------------------------------------------------------------
// providers

interface CgCoin {
  id?: unknown;
  symbol?: unknown;
  name?: unknown;
  image?: unknown;
  current_price?: unknown;
  market_cap?: unknown;
  market_cap_rank?: unknown;
  total_volume?: unknown;
  price_change_percentage_1h_in_currency?: unknown;
  price_change_percentage_24h_in_currency?: unknown;
  price_change_percentage_7d_in_currency?: unknown;
  price_change_percentage_14d_in_currency?: unknown;
  price_change_percentage_30d_in_currency?: unknown;
  price_change_percentage_1y_in_currency?: unknown;
  sparkline_in_7d?: { price?: unknown } | null;
}

export function normalizeCoinGecko(raw: unknown, page: number): Coin[] {
  if (!Array.isArray(raw)) throw new Error('CoinGecko: unexpected payload');
  const coins: Coin[] = [];
  for (const item of raw as CgCoin[]) {
    const price = num(item.current_price);
    const marketCap = num(item.market_cap);
    if (typeof item.id !== 'string' || typeof item.symbol !== 'string' || !price || !marketCap) continue;
    const symbol = item.symbol.toUpperCase();
    const change: Record<Timeframe, number | null> = {
      '15m': null,
      '30m': null,
      '1h': num(item.price_change_percentage_1h_in_currency),
      '6h': null,
      '12h': null,
      '24h': num(item.price_change_percentage_24h_in_currency),
      '7d': num(item.price_change_percentage_7d_in_currency),
      '14d': num(item.price_change_percentage_14d_in_currency),
      '30d': num(item.price_change_percentage_30d_in_currency),
      '1y': num(item.price_change_percentage_1y_in_currency),
    };
    const sparkSrc: unknown = item.sparkline_in_7d?.price;
    const rawSpark = Array.isArray(sparkSrc)
      ? sparkSrc.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      : [];
    const hasSpark = rawSpark.length > 10;
    coins.push({
      id: item.id,
      geckoId: item.id,
      symbol,
      name: typeof item.name === 'string' ? item.name : symbol,
      image: typeof item.image === 'string' && item.image.startsWith('http') ? item.image : null,
      rank: num(item.market_cap_rank) ?? (page - 1) * PAGE_SIZE + coins.length + 1,
      price,
      marketCap,
      volume24h: num(item.total_volume) ?? 0,
      change,
      sparkline: hasSpark ? downsample(rawSpark, SPARK_POINTS) : synthSparkline(item.id, price, change['7d']),
      sparklineSynthetic: !hasSpark,
      isStable: isPeggedLike(symbol, change),
    });
  }
  return coins;
}

interface PaprikaTicker {
  id?: unknown;
  name?: unknown;
  symbol?: unknown;
  rank?: unknown;
  quotes?: {
    USD?: {
      price?: unknown;
      volume_24h?: unknown;
      market_cap?: unknown;
      percent_change_15m?: unknown;
      percent_change_30m?: unknown;
      percent_change_1h?: unknown;
      percent_change_6h?: unknown;
      percent_change_12h?: unknown;
      percent_change_24h?: unknown;
      percent_change_7d?: unknown;
      percent_change_30d?: unknown;
      percent_change_1y?: unknown;
    };
  };
}

export function normalizePaprika(raw: unknown, page: number): Coin[] {
  if (!Array.isArray(raw)) throw new Error('CoinPaprika: unexpected payload');
  const lo = (page - 1) * PAGE_SIZE;
  const sorted = (raw as PaprikaTicker[])
    .filter((t) => typeof t.rank === 'number' && t.rank > lo && t.rank <= lo + PAGE_SIZE)
    .sort((a, b) => (a.rank as number) - (b.rank as number));
  const coins: Coin[] = [];
  for (const t of sorted) {
    const q = t.quotes?.USD;
    const price = num(q?.price);
    const marketCap = num(q?.market_cap);
    if (typeof t.id !== 'string' || typeof t.symbol !== 'string' || !price || !marketCap) continue;
    const symbol = t.symbol.toUpperCase();
    const change: Record<Timeframe, number | null> = {
      '15m': num(q?.percent_change_15m),
      '30m': num(q?.percent_change_30m),
      '1h': num(q?.percent_change_1h),
      '6h': num(q?.percent_change_6h),
      '12h': num(q?.percent_change_12h),
      '24h': num(q?.percent_change_24h),
      '7d': num(q?.percent_change_7d),
      '14d': null,
      '30d': num(q?.percent_change_30d),
      '1y': num(q?.percent_change_1y),
    };
    coins.push({
      id: t.id,
      geckoId: null,
      symbol,
      name: typeof t.name === 'string' ? t.name : symbol,
      image: `https://static.coinpaprika.com/coin/${t.id}/logo.png`,
      rank: t.rank as number,
      price,
      marketCap,
      volume24h: num(q?.volume_24h) ?? 0,
      change,
      sparkline: synthSparkline(t.id, price, change['7d']),
      sparklineSynthetic: true,
      isStable: isPeggedLike(symbol, change),
    });
  }
  return coins;
}

// [symbol, name, coingecko id, approx market cap in $B]
const MOCK_UNIVERSE: [string, string, string, number][] = [
  ['BTC', 'Bitcoin', 'bitcoin', 1800], ['ETH', 'Ethereum', 'ethereum', 420], ['USDT', 'Tether', 'tether', 160],
  ['XRP', 'XRP', 'ripple', 130], ['BNB', 'BNB', 'binancecoin', 120], ['SOL', 'Solana', 'solana', 95],
  ['USDC', 'USDC', 'usd-coin', 75], ['DOGE', 'Dogecoin', 'dogecoin', 30], ['TRX', 'TRON', 'tron', 28],
  ['ADA', 'Cardano', 'cardano', 25], ['HYPE', 'Hyperliquid', 'hyperliquid', 15], ['LINK', 'Chainlink', 'chainlink', 14],
  ['SUI', 'Sui', 'sui', 11], ['XLM', 'Stellar', 'stellar', 10], ['BCH', 'Bitcoin Cash', 'bitcoin-cash', 10],
  ['AVAX', 'Avalanche', 'avalanche-2', 9], ['HBAR', 'Hedera', 'hedera-hashgraph', 8], ['LTC', 'Litecoin', 'litecoin', 7.5],
  ['TON', 'Toncoin', 'the-open-network', 7], ['SHIB', 'Shiba Inu', 'shiba-inu', 7], ['DOT', 'Polkadot', 'polkadot', 6],
  ['XMR', 'Monero', 'monero', 6], ['UNI', 'Uniswap', 'uniswap', 5.5], ['DAI', 'Dai', 'dai', 5],
  ['PEPE', 'Pepe', 'pepe', 4.5], ['AAVE', 'Aave', 'aave', 4], ['NEAR', 'NEAR Protocol', 'near', 3.5],
  ['TAO', 'Bittensor', 'bittensor', 3.2], ['APT', 'Aptos', 'aptos', 3], ['ICP', 'Internet Computer', 'internet-computer', 3],
  ['ETC', 'Ethereum Classic', 'ethereum-classic', 2.8], ['ONDO', 'Ondo', 'ondo-finance', 2.6], ['KAS', 'Kaspa', 'kaspa', 2.5],
  ['POL', 'Polygon', 'polygon-ecosystem-token', 2.4], ['ENA', 'Ethena', 'ethena', 2.4], ['VET', 'VeChain', 'vechain', 2.2],
  ['ATOM', 'Cosmos Hub', 'cosmos', 2], ['RENDER', 'Render', 'render-token', 2], ['ALGO', 'Algorand', 'algorand', 1.9],
  ['FIL', 'Filecoin', 'filecoin', 1.8], ['ARB', 'Arbitrum', 'arbitrum', 1.8], ['WLD', 'Worldcoin', 'worldcoin-wld', 1.7],
  ['FET', 'Artificial Superintelligence Alliance', 'fetch-ai', 1.6], ['TRUMP', 'Official Trump', 'official-trump', 1.6],
  ['BONK', 'Bonk', 'bonk', 1.5], ['SEI', 'Sei', 'sei-network', 1.4], ['OP', 'Optimism', 'optimism', 1.3],
  ['INJ', 'Injective', 'injective-protocol', 1.2], ['TIA', 'Celestia', 'celestia', 1.1], ['JUP', 'Jupiter', 'jupiter-exchange-solana', 1.1],
  ['WIF', 'dogwifhat', 'dogwifcoin', 1], ['FLOKI', 'FLOKI', 'floki', 1], ['IMX', 'Immutable', 'immutable-x', 0.9],
  ['GRT', 'The Graph', 'the-graph', 0.9], ['STX', 'Stacks', 'blockstack', 0.9], ['VIRTUAL', 'Virtuals Protocol', 'virtual-protocol', 0.9],
  ['PENGU', 'Pudgy Penguins', 'pudgy-penguins', 0.85], ['THETA', 'Theta Network', 'theta-token', 0.8], ['LDO', 'Lido DAO', 'lido-dao', 0.8],
  ['FARTCOIN', 'Fartcoin', 'fartcoin', 0.8], ['S', 'Sonic', 'sonic-3', 0.75], ['XTZ', 'Tezos', 'tezos', 0.7],
  ['SAND', 'The Sandbox', 'the-sandbox', 0.65], ['IOTA', 'IOTA', 'iota', 0.6], ['JASMY', 'JasmyCoin', 'jasmycoin', 0.6],
  ['AR', 'Arweave', 'arweave', 0.55], ['EGLD', 'MultiversX', 'elrond-erd-2', 0.5], ['AKT', 'Akash Network', 'akash-network', 0.45],
  ['HNT', 'Helium', 'helium', 0.45], ['BRETT', 'Brett', 'based-brett', 0.45], ['POPCAT', 'Popcat', 'popcat', 0.4],
  ['GALA', 'GALA', 'gala', 0.4], ['MANA', 'Decentraland', 'decentraland', 0.4], ['ARKM', 'Arkham', 'arkham', 0.35],
  ['IO', 'io.net', 'io', 0.3], ['KAITO', 'Kaito', 'kaito', 0.3], ['MOG', 'Mog Coin', 'mog-coin', 0.3],
  ['AIOZ', 'AIOZ Network', 'aioz-network', 0.28], ['NEIRO', 'Neiro', 'neiro-3', 0.25], ['GOAT', 'Goatseus Maximus', 'goatseus-maximus', 0.25],
  ['MOODENG', 'Moo Deng', 'moo-deng', 0.2],
];

/** ranks beyond the curated universe get neutral placeholder tickers */
function mockUniverse(page: number): [string, string, string, number][] {
  if (page === 1) return MOCK_UNIVERSE;
  return Array.from({ length: PAGE_SIZE }, (_, i) => {
    const rank = (page - 1) * PAGE_SIZE + i + 1;
    return [`ALT${rank}`, `Altcoin #${rank}`, `alt-${rank}`, 0.18 * Math.pow(0.985, rank - 100)];
  });
}

export function generateMock(now: number, page: number): Coin[] {
  const day = Math.floor(now / 86_400_000);
  const minute = Math.floor(now / 60_000);
  const market = rng(hashString(`market:${day}`));
  const m24 = gauss(market) * 3;
  const m7 = gauss(market) * 7;
  const m30 = gauss(market) * 14;
  const m1 = gauss(rng(hashString(`m1:${minute}`))) * 0.4;

  const offset = page === 1 ? 0 : (page - 1) * PAGE_SIZE;
  return mockUniverse(page).map(([symbol, name, geckoId, capB], j) => {
    const i = offset + j;
    const r = rng(hashString(`${symbol}:${day}`));
    const drift = rng(hashString(`${symbol}:${minute}`));
    const stable = STABLES.has(symbol);
    const beta = stable ? 0 : 0.7 + r() * 1.3;
    const idio = stable ? 0.02 : 1 + (1 - capB / 2000) * 2.5;
    const c24 = stable ? gauss(r) * 0.03 : m24 * beta + gauss(r) * 2.2 * idio + gauss(drift) * 0.15;
    const c1 = stable ? gauss(drift) * 0.01 : m1 * beta + c24 / 12 + gauss(drift) * 0.5 * idio;
    const c7 = stable ? gauss(r) * 0.05 : m7 * beta + gauss(r) * 5 * idio;
    const c30 = stable ? gauss(r) * 0.1 : m30 * beta + gauss(r) * 10 * idio;
    const marketCap = capB * 1e9 * (1 + c24 / 100) * (0.98 + r() * 0.04);
    const baseRatio = stable ? 0.4 + r() * 0.8 : Math.exp(gauss(r) * 0.8) * 0.045;
    const spike = !stable && r() < 0.08 ? 4 + r() * 6 : 1;
    const price = stable ? 1 + gauss(drift) * 0.0004 : (capB * 1e9) / (1e7 * (1 + i * i * 4)) * (1 + c24 / 100);
    const id = `mock-${geckoId}`;
    return {
      id,
      geckoId: page === 1 ? geckoId : null,
      symbol,
      name,
      image: null,
      rank: i + 1,
      price,
      marketCap,
      volume24h: marketCap * baseRatio * spike,
      change: {
        '15m': c1 * 0.3 + gauss(drift) * 0.1,
        '30m': c1 * 0.55 + gauss(drift) * 0.15,
        '1h': c1,
        '6h': c24 * 0.3 + c1,
        '12h': c24 * 0.55,
        '24h': c24,
        '7d': c7,
        '14d': (c7 + c30) / 2,
        '30d': c30,
        '1y': stable ? gauss(r) * 0.3 : c30 * 2.5 + gauss(r) * 40,
      },
      sparkline: synthSparkline(`${id}:${day}`, price, c7, stable ? 0.0005 : 0.01),
      sparklineSynthetic: true,
      isStable: stable,
    } satisfies Coin;
  });
}

// ---------------------------------------------------------------------------
// short periods (15m / 30m / 6h / 12h): CoinGecko's free API has none of them.
// Primary: CoinPaprika /tickers (all coins in one call, market-wide price). Backup: Binance
// rolling-window tickers (data-api.binance.vision, no key) for coins listed there.

type ShortChange = Partial<Record<Timeframe, number | null>>;
interface PaprikaShort {
  price: number;
  rank: number;
  ch: ShortChange;
}

let paprikaIndex: { at: number; map: Map<string, PaprikaShort[]> } | null = null;
let paprikaFailedAt = 0;
const PAPRIKA_TTL_MS = 4 * 60_000;

async function getPaprikaIndex(deadline?: number): Promise<Map<string, PaprikaShort[]>> {
  if (paprikaIndex && Date.now() - paprikaIndex.at < PAPRIKA_TTL_MS) return paprikaIndex.map;
  const stale = paprikaIndex && Date.now() - paprikaIndex.at < 30 * 60_000 ? paprikaIndex.map : null;
  if (Date.now() - paprikaFailedAt < FAILURE_BACKOFF_MS) {
    if (stale) return stale;
    throw new Error('CoinPaprika: backing off after a failed call');
  }
  try {
    const raw = await fetchJson(PAPRIKA_URL, deadline);
    if (!Array.isArray(raw)) throw new Error('CoinPaprika: unexpected payload');
    const map = new Map<string, PaprikaShort[]>();
    for (const t of raw as PaprikaTicker[]) {
      const q = t.quotes?.USD;
      const price = num(q?.price);
      if (typeof t.symbol !== 'string' || !price || typeof t.rank !== 'number' || t.rank <= 0) continue;
      const sym = t.symbol.toUpperCase();
      const entry: PaprikaShort = {
        price,
        rank: t.rank,
        ch: { '15m': num(q?.percent_change_15m), '30m': num(q?.percent_change_30m), '6h': num(q?.percent_change_6h), '12h': num(q?.percent_change_12h) },
      };
      const list = map.get(sym);
      if (list) list.push(entry);
      else map.set(sym, [entry]);
    }
    paprikaIndex = { at: Date.now(), map };
    return map;
  } catch (err) {
    if (!(err instanceof BudgetError)) paprikaFailedAt = Date.now();
    if (stale) return stale;
    throw err;
  }
}

const near = (a: number, b: number, tol: number) => Math.abs(a / b - 1) <= tol;

let binanceSymbols: { at: number; set: Set<string> } | null = null;
let binanceFailedAt = 0;
const BINANCE = 'https://data-api.binance.vision/api/v3';

async function binanceShort(coins: Coin[], deadline?: number): Promise<Map<string, ShortChange>> {
  if (!binanceSymbols || Date.now() - binanceSymbols.at > 3_600_000) {
    if (Date.now() - binanceFailedAt < FAILURE_BACKOFF_MS) throw new Error('Binance: backing off after a failed call');
    try {
      const all = (await fetchJson(`${BINANCE}/ticker/price`, deadline)) as { symbol?: unknown }[];
      if (!Array.isArray(all)) throw new Error('Binance: unexpected payload');
      binanceSymbols = { at: Date.now(), set: new Set(all.map((x) => String(x.symbol))) };
    } catch (err) {
      if (!(err instanceof BudgetError)) binanceFailedAt = Date.now();
      throw err;
    }
  }
  const listed = coins.filter((c) => !c.isStable && binanceSymbols!.set.has(`${c.symbol}USDT`));
  const out = new Map<string, ShortChange>();
  const windows: [Timeframe, string][] = [['15m', '15m'], ['30m', '30m'], ['6h', '6h'], ['12h', '12h']];
  for (let i = 0; i < listed.length; i += 100) {
    const chunk = listed.slice(i, i + 100);
    const symbols = encodeURIComponent(JSON.stringify(chunk.map((c) => `${c.symbol}USDT`)));
    const results = await Promise.all(
      windows.map(([, w]) =>
        fetchJsonCached(`${BINANCE}/ticker?type=MINI&windowSize=${w}&symbols=${symbols}`, 60_000, deadline).catch(() => []),
      ),
    );
    results.forEach((rows, wi) => {
      if (!Array.isArray(rows)) return;
      for (const row of rows as { symbol?: string; openPrice?: string; lastPrice?: string }[]) {
        const coin = chunk.find((c) => `${c.symbol}USDT` === row.symbol);
        const open = Number(row.openPrice);
        const last = Number(row.lastPrice);
        // guard against ticker collisions: Binance price must match the market price
        if (!coin || !(open > 0) || !(last > 0) || !near(last, coin.price, 0.05)) continue;
        const ch = out.get(coin.id) ?? {};
        ch[windows[wi][0]] = (last / open - 1) * 100;
        out.set(coin.id, ch);
      }
    });
  }
  return out;
}

/** fills 15m / 30m / 6h / 12h in place; never throws */
export async function enrichShort(coins: Coin[], deadline?: number): Promise<void> {
  const todo = coins.filter((c) => SHORT.some((tf) => c.change[tf] === null));
  if (!todo.length) return;
  let missing = todo;
  try {
    const idx = await getPaprikaIndex(deadline);
    missing = [];
    for (const c of todo) {
      // same ticker, price within 3%; ties broken by the closest rank
      const best = (idx.get(c.symbol) ?? [])
        .filter((e) => near(e.price, c.price, 0.03))
        .sort((a, b) => Math.abs(a.rank - c.rank) - Math.abs(b.rank - c.rank))[0];
      if (best) for (const tf of SHORT) if (c.change[tf] === null) c.change[tf] = best.ch[tf] ?? null;
      if (SHORT.some((tf) => c.change[tf] === null)) missing.push(c);
    }
  } catch {
    /* CoinPaprika down / out of quota — Binance below */
  }
  if (!missing.length) return;
  try {
    const bn = await binanceShort(missing, deadline);
    for (const c of missing) {
      const ch = bn.get(c.id);
      if (ch) for (const tf of SHORT) if (c.change[tf] === null) c.change[tf] = ch[tf] ?? null;
    }
  } catch {
    /* no short-period data this round */
  }
}

// ---------------------------------------------------------------------------
// sentiment

export function computeSentiment(coins: Coin[]): Sentiment {
  const core = coins.filter((c) => !c.isStable).sort((a, b) => a.rank - b.rank);
  const top = core.slice(0, 50);
  const weightedChange = {} as Record<Timeframe, number>;
  for (const tf of TIMEFRAMES) {
    let wSum = 0;
    let acc = 0;
    for (const c of top) {
      const ch = c.change[tf];
      if (ch === null) continue;
      wSum += c.marketCap;
      acc += c.marketCap * ch;
    }
    weightedChange[tf] = wSum > 0 ? acc / wSum : 0;
  }
  const breadthSet = core.slice(0, 100).filter((c) => c.change['24h'] !== null);
  const breadth = breadthSet.length
    ? (breadthSet.filter((c) => (c.change['24h'] ?? 0) > 0).length / breadthSet.length) * 100
    : 50;
  const raw = 50 + weightedChange['24h'] * 5 + weightedChange['7d'] * 0.8 + (breadth - 50) * 0.35;
  const index = Math.round(clamp(raw, 0, 100));
  const label: SentimentLabel =
    index < 20 ? 'Extreme Fear' : index < 40 ? 'Fear' : index < 60 ? 'Neutral' : index < 80 ? 'Greed' : 'Extreme Greed';
  return { index, label, weightedChange, breadth: Math.round(breadth) };
}

// ---------------------------------------------------------------------------
// orchestration

const memory = new Map<number, { payload: MarketsResponse; storedAt: number }>();

/** `?ids=a,b,c` — specific CoinGecko ids (watchlist / search picks beyond the loaded pages) */
export function parseIds(v: unknown): string[] {
  const raw = Array.isArray(v) ? v[0] : v;
  if (typeof raw !== 'string') return [];
  const ids = raw
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter((x) => /^[a-z0-9][a-z0-9-]{0,80}$/.test(x));
  return [...new Set(ids)].sort().slice(0, 50);
}

export async function buildCoinsByIds(ids: string[], deadline = requestDeadline()): Promise<Coin[]> {
  if (!ids.length) return [];
  const url =
    'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&sparkline=true' +
    `&${CG_CHANGES}&per_page=${ids.length}&ids=${ids.join('%2C')}`;
  const coins = normalizeCoinGecko(await fetchJsonCached(url, 60_000, deadline), 1);
  await enrichShort(coins, deadline);
  return coins;
}

export function parsePage(v: unknown): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1;
}

export function makePayload(coins: Coin[], source: DataSource, provider: DataProvider, updatedAt: number, note?: string): MarketsResponse {
  return { coins, updatedAt, source, provider, sentiment: computeSentiment(coins), ...(note ? { note } : {}) };
}

/**
 * One page of 100 coins by market cap. Note: `sentiment` is computed from the coins of this
 * page; the client takes the market-wide one from page 1.
 */
export async function buildMarketsPayload(page = 1): Promise<MarketsResponse> {
  const now = Date.now();
  const deadline = now + REQUEST_BUDGET_MS;
  const mem = memory.get(page);

  // Warm lambda instance: reuse the last good response instead of hitting upstream again.
  if (mem && now - mem.storedAt < memoryFreshMs(page)) {
    return { ...mem.payload, source: mem.payload.source === 'live' ? 'cached' : mem.payload.source };
  }

  const errors: string[] = [];

  try {
    const coins = normalizeCoinGecko(await fetchJson(cgUrl(page), deadline, PRIMARY_TIMEOUT_MS), page);
    if (coins.length < 20) throw new Error(`CoinGecko returned only ${coins.length} coins`);
    await enrichShort(coins, deadline);
    const payload = makePayload(coins, 'live', 'coingecko', now);
    memory.set(page, { payload, storedAt: now });
    return payload;
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  if (mem && mem.payload.provider === 'coingecko' && now - mem.storedAt < MEMORY_STALE_MS) {
    return { ...mem.payload, source: 'cached', note: `Upstream unavailable (${errors.join('; ')}), serving last good snapshot` };
  }

  try {
    const coins = normalizePaprika(await fetchJson(PAPRIKA_URL, deadline), page);
    if (coins.length < 20) throw new Error(`CoinPaprika returned only ${coins.length} coins`);
    const payload = makePayload(coins, 'fallback', 'coinpaprika', now, `CoinGecko unavailable: ${errors.join('; ')}`);
    memory.set(page, { payload, storedAt: now });
    return payload;
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  return makePayload(generateMock(now, page), 'mock', 'mock', now, `All providers unavailable: ${errors.join('; ')}`);
}

// ---------------------------------------------------------------------------
// Vercel Node.js handler (typed structurally — no @vercel/node dependency needed)

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}
interface ApiResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
  end(): unknown;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  try {
    const ids = parseIds(req.query?.ids);
    if (ids.length) {
      const coins = await buildCoinsByIds(ids);
      res.setHeader('Cache-Control', 'public, s-maxage=90, stale-while-revalidate=300');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.status(200).json({ coins, updatedAt: Date.now() });
      return;
    }
    const page = parsePage(req.query?.page);
    const payload = await buildMarketsPayload(page);
    const healthy = payload.source === 'live' || payload.source === 'cached';
    res.setHeader(
      'Cache-Control',
      !healthy
        ? 'public, s-maxage=20, stale-while-revalidate=60'
        : page === 1
          ? 'public, s-maxage=60, stale-while-revalidate=120'
          : 'public, s-maxage=180, stale-while-revalidate=300',
    );
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.status(200).json(payload);
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ error: err instanceof Error ? err.message : 'Internal error' });
  }
}
