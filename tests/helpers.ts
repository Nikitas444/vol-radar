import type { Coin, Timeframe } from '../src/types/market';

const ALL_TF: Timeframe[] = ['15m', '30m', '1h', '6h', '12h', '24h', '7d', '14d', '30d', '1y'];

/** a coin with sane defaults; `change` may list only the periods a test cares about (the rest are 0) */
export function makeCoin(p: Partial<Omit<Coin, 'change'>> & { symbol: string; change?: Partial<Record<Timeframe, number | null>> }): Coin {
  const change = Object.fromEntries(ALL_TF.map((tf) => [tf, 0])) as Record<Timeframe, number | null>;
  return {
    id: p.id ?? p.symbol.toLowerCase(),
    geckoId: p.geckoId ?? p.symbol.toLowerCase(),
    name: p.name ?? p.symbol,
    image: null,
    rank: 1,
    price: 1,
    marketCap: 1e9,
    volume24h: 1e8,
    sparkline: [1, 1],
    sparklineSynthetic: false,
    isStable: false,
    ...p,
    change: { ...change, ...(p.change ?? {}) },
  };
}

/** CoinGecko /coins/markets row */
export function cgRow(id: string, symbol: string, price: number, rank: number, extra: Record<string, unknown> = {}) {
  return {
    id,
    symbol: symbol.toLowerCase(),
    name: symbol,
    image: `https://coin-images.coingecko.com/${id}.png`,
    current_price: price,
    market_cap: price * 1e8,
    market_cap_rank: rank,
    total_volume: price * 1e7,
    price_change_percentage_1h_in_currency: 1,
    price_change_percentage_24h_in_currency: 5,
    price_change_percentage_7d_in_currency: 10,
    price_change_percentage_14d_in_currency: 12,
    price_change_percentage_30d_in_currency: 20,
    price_change_percentage_1y_in_currency: 50,
    sparkline_in_7d: { price: Array.from({ length: 168 }, (_, i) => price * (1 + i / 1000)) },
    ...extra,
  };
}

/** CoinPaprika /tickers row */
export function ppRow(id: string, symbol: string, price: number, rank: number, ch15 = 0.5) {
  return {
    id,
    name: symbol,
    symbol,
    rank,
    quotes: {
      USD: {
        price,
        volume_24h: price * 1e7,
        market_cap: price * 1e8,
        percent_change_15m: ch15,
        percent_change_30m: ch15 * 2,
        percent_change_1h: 1,
        percent_change_6h: 3,
        percent_change_12h: 4,
        percent_change_24h: 5,
        percent_change_7d: 10,
        percent_change_30d: 20,
        percent_change_1y: 50,
      },
    },
  };
}

type Route = (url: string) => unknown | Promise<unknown>;

/** stub global fetch: first route whose test matches the URL answers; `status` lets a route fail */
export function stubFetch(routes: [RegExp, Route | { status: number }][]) {
  const calls: string[] = [];
  const fn = async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push(url);
    for (const [re, r] of routes) {
      if (!re.test(url)) continue;
      if (typeof r === 'object' && 'status' in r) return new Response('{}', { status: r.status });
      return new Response(JSON.stringify(await r(url)), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response('not found', { status: 404 });
  };
  return { fn, calls };
}
