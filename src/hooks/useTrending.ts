import { useEffect, useState } from 'react';
import type { TrendingCoin } from '../types/market';
import { fetchTrending } from '../lib/api';

/** the list changes slowly and the CDN keeps it for 10 minutes */
const REFRESH_MS = 600_000;
const EMPTY: TrendingCoin[] = [];

/**
 * Trending searches. An extra: a failed load leaves the previous list (or none) and nothing else
 * in the app notices.
 */
export function useTrending(): TrendingCoin[] {
  const [list, setList] = useState<TrendingCoin[]>(EMPTY);
  useEffect(() => {
    const ac = new AbortController();
    const load = () =>
      fetchTrending(ac.signal)
        .then((coins) => !ac.signal.aborted && setList(coins))
        .catch(() => {});
    void load();
    const timer = window.setInterval(() => document.visibilityState === 'visible' && void load(), REFRESH_MS);
    return () => {
      ac.abort();
      window.clearInterval(timer);
    };
  }, []);
  return list;
}
