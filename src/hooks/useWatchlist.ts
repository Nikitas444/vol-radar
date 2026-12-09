import { useCallback, useMemo } from 'react';
import type { Coin } from '../types/market';
import { useLocalStorage } from './useLocalStorage';

const sanitize = (raw: unknown): string[] =>
  Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string').slice(0, 500) : [];

const sanitizeIds = (raw: unknown): Record<string, string> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'string') out[k] = v;
  return out;
};

/**
 * Watchlist keyed by ticker so it survives provider switches (CoinGecko ↔ CoinPaprika).
 * The CoinGecko id of each starred coin is remembered too, so coins outside the loaded rank
 * pages can still be fetched for the watchlist preset.
 */
export function useWatchlist() {
  const [list, setList] = useLocalStorage<string[]>('vol-radar:watchlist', [], sanitize);
  const [ids, setIds] = useLocalStorage<Record<string, string>>('vol-radar:watchlist-ids', {}, sanitizeIds);
  const set = useMemo(() => new Set(list), [list]);
  const toggle = useCallback(
    (coin: Coin) => {
      const sym = coin.symbol;
      setList((prev) => (prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]));
      if (coin.geckoId) setIds((prev) => (prev[sym] === coin.geckoId ? prev : { ...prev, [sym]: coin.geckoId as string }));
    },
    [setList, setIds],
  );
  return { watchlist: set, watchIds: ids, toggle };
}
