import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Coin, MarketsResponse } from '../types/market';
import { applyLive } from '../lib/live';
import { NO_PRICES, type LivePrices } from './useLive';
import { MANUAL_COOLDOWN_MS, PAGES, REFRESH_INTERVAL_MS } from '../lib/constants';

function isMarketsResponse(v: unknown): v is MarketsResponse {
  if (!v || typeof v !== 'object') return false;
  const o = v as Partial<MarketsResponse>;
  return Array.isArray(o.coins) && typeof o.updatedAt === 'number' && typeof o.source === 'string' && !!o.sentiment;
}

export interface MarketsState {
  /** coins of the shown page; sentiment is always the market-wide one from page 1 */
  data: MarketsResponse | null;
  /** page whose coins are in `data` (lags `page` while a new page loads) */
  shownPage: number;
  /** coins of each rank page loaded so far */
  pages: Record<number, MarketsResponse>;
  /** every coin loaded so far across pages — for search, watchlist and the coin drawer */
  known: Coin[];
  /** the same coins as they came from the API, without live prices */
  snapshot: Coin[];
  error: string | null;
  loading: boolean;
  /** epoch ms until which manual refresh is disabled */
  cooldownUntil: number;
  refresh: () => void;
}

const EMPTY: Coin[] = [];

function merge(pages: Record<number, MarketsResponse>): Coin[] {
  const keys = Object.keys(pages);
  if (!keys.length) return EMPTY;
  const seen = new Map<string, Coin>();
  for (const k of keys) for (const c of pages[Number(k)].coins) if (!seen.has(c.id)) seen.set(c.id, c);
  return [...seen.values()].sort((a, b) => a.rank - b.rank);
}

async function fetchPage(page: number, signal: AbortSignal): Promise<MarketsResponse> {
  // `no-store` only skips the browser cache; the Vercel CDN still dedupes upstream calls.
  const res = await fetch(`/api/markets?page=${page}`, { signal, cache: 'no-store' });
  if (!res.ok) throw new Error(`API responded ${res.status}`);
  const json: unknown = await res.json();
  if (!isMarketsResponse(json)) throw new Error('Malformed API response');
  return json;
}

/** the averages next to the filters and rank ranges need every page, but not every minute */
const BACKGROUND_REFRESH_MS = 5 * 60_000;

/**
 * Page 1 is always loaded (market sentiment + the default view); the selected page in addition.
 * `allPages` loads every rank page: filters look through the whole top 300, not one hundred.
 * Otherwise the remaining pages follow in the background, at most once in five minutes.
 * With CDN caching this costs the free upstream at most one call per page per cache window.
 */
export function useMarkets(page: number, allPages = false, prices: LivePrices = NO_PRICES): MarketsState {
  const [rawPages, setPages] = useState<Record<number, MarketsResponse>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const inflight = useRef<AbortController | null>(null);
  const lastLoad = useRef(0);
  const pageRef = useRef(page);
  pageRef.current = page;
  const allRef = useRef(allPages);
  allRef.current = allPages;

  const loadedAt = useRef<Record<number, number>>({});

  const load = useCallback(async () => {
    inflight.current?.abort();
    const ac = new AbortController();
    inflight.current = ac;
    lastLoad.current = Date.now();
    setLoading(true);
    const wanted = allRef.current ? [...PAGES] : pageRef.current === 1 ? [1] : [1, pageRef.current];
    try {
      const results = await Promise.allSettled(wanted.map((p) => fetchPage(p, ac.signal)));
      if (ac.signal.aborted) return;
      setPages((prev) => {
        const next = { ...prev };
        results.forEach((r, i) => {
          if (r.status === 'fulfilled') next[wanted[i]] = r.value;
        });
        return next;
      });
      results.forEach((r, i) => r.status === 'fulfilled' && (loadedAt.current[wanted[i]] = Date.now()));
      // after the visible page, never instead of it; a failure here only leaves an average out
      const rest = PAGES.filter((p) => !wanted.includes(p) && Date.now() - (loadedAt.current[p] ?? 0) > BACKGROUND_REFRESH_MS);
      for (const p of rest) {
        fetchPage(p, ac.signal)
          .then((r) => {
            if (ac.signal.aborted) return;
            loadedAt.current[p] = Date.now();
            setPages((prev) => ({ ...prev, [p]: r }));
          })
          .catch(() => {});
      }
      const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
      setError(failed ? (failed.reason instanceof Error ? failed.reason.message : 'Network error') : null);
    } finally {
      if (inflight.current === ac) {
        inflight.current = null;
        setLoading(false);
      }
    }
  }, []);

  // initial load + whenever the page changes or a filter starts needing every page
  useEffect(() => {
    void load();
  }, [load, page, allPages]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoad.current > REFRESH_INTERVAL_MS) void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      inflight.current?.abort();
    };
  }, [load]);

  const refresh = useCallback(() => {
    const now = Date.now();
    if (now < cooldownUntil) return;
    setCooldownUntil(now + MANUAL_COOLDOWN_MS);
    void load();
  }, [cooldownUntil, load]);

  const pages = useMemo(() => {
    if (!prices.size) return rawPages;
    const out: Record<number, MarketsResponse> = {};
    for (const [n, p] of Object.entries(rawPages)) out[Number(n)] = { ...p, coins: p.coins.map((c) => applyLive(c, prices.get(c.id))) };
    return out;
  }, [rawPages, prices]);

  // keep showing the previous page until the requested one arrives — no empty flash
  const lastShown = useRef(1);
  const shownPage = pages[page] ? page : pages[lastShown.current] ? lastShown.current : page;
  lastShown.current = shownPage;

  const data = useMemo<MarketsResponse | null>(() => {
    const d = pages[shownPage];
    if (!d) return null;
    const market = pages[1]?.sentiment;
    return market && shownPage !== 1 ? { ...d, sentiment: market } : d;
  }, [pages, shownPage]);

  const known = useMemo(() => merge(pages), [pages]);
  const snapshot = useMemo(() => merge(rawPages), [rawPages]);

  return { data, pages, shownPage, known, snapshot, error, loading: loading || shownPage !== page, cooldownUntil, refresh };
}
