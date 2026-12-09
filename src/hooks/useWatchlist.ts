import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';

const sanitize = (raw: unknown): string[] =>
  Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string').slice(0, 500) : [];

/** Watchlist keyed by ticker so it survives provider switches (CoinGecko ↔ CoinPaprika). */
export function useWatchlist() {
  const [list, setList] = useLocalStorage<string[]>('vol-radar:watchlist', [], sanitize);
  const set = useMemo(() => new Set(list), [list]);
  const toggle = useCallback(
    (symbol: string) => setList((prev) => (prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol])),
    [setList],
  );
  return { watchlist: set, toggle };
}
