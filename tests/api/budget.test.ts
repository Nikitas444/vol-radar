import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cgRow } from '../helpers';

/**
 * Upstreams that accept the connection and never answer. Each call has its own timeout, and they run
 * one after another, so without a shared deadline the function outlives Vercel's 10 s `maxDuration`
 * and the visitor gets a 504 instead of the fallback.
 */
const MAX_DURATION_MS = 10_000;

type Mode = 'hang' | 'ok' | 429;

function hangingFetch(mode: Record<string, Mode>) {
  const calls: string[] = [];
  const fn = (input: string | URL | Request, init?: RequestInit) => {
    const host = new URL(String(input)).host;
    calls.push(host);
    const m = mode[host] ?? 'hang';
    if (m === 'hang') {
      return new Promise<Response>((_, reject) => {
        const signal = init?.signal;
        if (!signal) return; // would hang forever: every upstream call must carry a timeout
        signal.addEventListener('abort', () => reject(signal.reason));
      });
    }
    if (m === 429) return Promise.resolve(new Response('{}', { status: 429 }));
    const rows = Array.from({ length: 30 }, (_, i) => cgRow(`c${i}`, `C${i}`, 10 + i, i + 1));
    return Promise.resolve(new Response(JSON.stringify(rows), { status: 200 }));
  };
  return { fn, calls };
}

/** runs `task` on fake timers and returns how much (fake) time it took */
async function timed<T>(task: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const start = Date.now();
  let done = false;
  const p = task().finally(() => (done = true));
  for (let i = 0; i < 400 && !done; i++) await vi.advanceTimersByTimeAsync(100);
  return { value: await p, ms: Date.now() - start };
}

beforeEach(() => {
  delete process.env.COINGECKO_DEMO_KEY;
  vi.useFakeTimers();
  // AbortSignal.timeout runs on a native timer that fake timers cannot advance
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms: number) => {
    const c = new AbortController();
    setTimeout(() => c.abort(new DOMException('The operation timed out', 'TimeoutError')), ms);
    return c.signal;
  });
  vi.resetModules();
});

afterEach(() => vi.useRealTimers());

describe('request time budget', () => {
  it('answers with mock data inside the function limit when every upstream hangs', async () => {
    const { buildMarketsPayload } = await import('../../api/markets');
    vi.stubGlobal('fetch', hangingFetch({}).fn);
    const { value, ms } = await timed(() => buildMarketsPayload(1));
    expect(value.source).toBe('mock');
    expect(ms).toBeLessThan(MAX_DURATION_MS - 1000);
  });

  it('keeps live CoinGecko data when the short-period sources hang', async () => {
    const { buildMarketsPayload } = await import('../../api/markets');
    vi.stubGlobal('fetch', hangingFetch({ 'api.coingecko.com': 'ok' }).fn);
    const { value, ms } = await timed(() => buildMarketsPayload(1));
    expect(value.source).toBe('live');
    expect(value.provider).toBe('coingecko');
    expect(ms).toBeLessThan(MAX_DURATION_MS - 1000);
  });

  it('leaves a hung source alone for a minute instead of waiting on it again', async () => {
    const { buildMarketsPayload } = await import('../../api/markets');
    const { fn, calls } = hangingFetch({ 'api.coingecko.com': 'ok' });
    vi.stubGlobal('fetch', fn);
    await timed(() => buildMarketsPayload(1));
    calls.length = 0;
    const second = await timed(() => buildMarketsPayload(2));
    expect(second.value.source).toBe('live');
    expect(second.ms).toBeLessThan(1000);
    expect(calls).toEqual(['api.coingecko.com']);
    // ...and tries it again once the pause is over
    await vi.advanceTimersByTimeAsync(61_000);
    calls.length = 0;
    await timed(() => buildMarketsPayload(3));
    expect(calls).toContain('api.coinpaprika.com');
  });

  it('whole-market search fits the limit when CoinGecko hangs', async () => {
    const { searchMarket } = await import('../../api/search');
    vi.stubGlobal('fetch', hangingFetch({}).fn);
    const start = Date.now();
    let error: unknown;
    const p = searchMarket('apt').catch((e) => (error = e));
    for (let i = 0; i < 400 && error === undefined; i++) await vi.advanceTimersByTimeAsync(100);
    await p;
    expect(error).toBeDefined();
    expect(Date.now() - start).toBeLessThan(MAX_DURATION_MS - 1000);
  });
});
