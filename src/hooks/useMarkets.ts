import { useCallback, useEffect, useRef, useState } from 'react';
import type { MarketsResponse } from '../types/market';
import { MANUAL_COOLDOWN_MS, REFRESH_INTERVAL_MS } from '../lib/constants';

function isMarketsResponse(v: unknown): v is MarketsResponse {
  if (!v || typeof v !== 'object') return false;
  const o = v as Partial<MarketsResponse>;
  return Array.isArray(o.coins) && typeof o.updatedAt === 'number' && typeof o.source === 'string' && !!o.sentiment;
}

export interface MarketsState {
  data: MarketsResponse | null;
  error: string | null;
  loading: boolean;
  /** epoch ms until which manual refresh is disabled */
  cooldownUntil: number;
  refresh: () => void;
}

export function useMarkets(): MarketsState {
  const [data, setData] = useState<MarketsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const inflight = useRef<AbortController | null>(null);
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    inflight.current?.abort();
    const ac = new AbortController();
    inflight.current = ac;
    lastLoad.current = Date.now();
    setLoading(true);
    try {
      // `no-store` only skips the browser cache; the Vercel CDN still dedupes upstream calls.
      const res = await fetch('/api/markets', { signal: ac.signal, cache: 'no-store' });
      if (!res.ok) throw new Error(`API responded ${res.status}`);
      const json: unknown = await res.json();
      if (!isMarketsResponse(json)) throw new Error('Malformed API response');
      setData(json);
      setError(null);
    } catch (err) {
      if (ac.signal.aborted) return;
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      if (inflight.current === ac) {
        inflight.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load();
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

  return { data, error, loading, cooldownUntil, refresh };
}
