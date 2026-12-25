import { useEffect, useRef, useState } from 'react';
import type { Coin } from '../types/market';
import { LiveConnection, LiveStore, type LiveCallbacks } from '../lib/live';

export type LivePrices = ReadonlyMap<string, number>;
export const NO_PRICES: LivePrices = new Map();
/** how often the numbers on screen take the live prices in; the bubbles glimmer at once */
const COMMIT_MS = 10_000;

/** Live prices for `coins` (the untouched snapshot). Off, or in a hidden tab, there is no connection at all. */
export function useLive(coins: Coin[], enabled: boolean, setPrices: (p: LivePrices) => void, cb: LiveCallbacks): boolean {
  const [connected, setConnected] = useState(false);
  const cbRef = useRef(cb);
  cbRef.current = cb;
  const storeRef = useRef<LiveStore | null>(null);
  storeRef.current ??= new LiveStore({
    onTick: (id, dir) => cbRef.current.onTick?.(id, dir),
    onMove: (id, pct) => cbRef.current.onMove?.(id, pct),
  });
  const store = storeRef.current;

  useEffect(() => store.setCoins(coins), [store, coins]);

  const ready = coins.length > 0;
  useEffect(() => {
    if (!enabled || !ready) return;
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const light = !!saver || window.matchMedia('(pointer: coarse)').matches;
    let first = true;
    const commit = () => setPrices(store.prices.size ? new Map(store.prices) : NO_PRICES);
    const conn = new LiveConnection(
      store,
      (on) => {
        setConnected(on);
        if (!on) setPrices(NO_PRICES);
        else if (first) {
          first = false;
          window.setTimeout(commit, 1500);
        }
      },
      light,
    );
    const sync = () => (document.visibilityState === 'visible' ? conn.start() : conn.stop());
    sync();
    const timer = window.setInterval(() => document.visibilityState === 'visible' && commit(), COMMIT_MS);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
      conn.stop();
    };
  }, [store, enabled, ready, setPrices]);

  return connected;
}
