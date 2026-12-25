import { useCallback, useEffect, useRef, useState } from 'react';
import type { PresetId } from '../lib/presets';

/** «On air»: full screen, no controls, the screen stays awake, filters and tabs change by themselves */
export interface AirView {
  preset: PresetId;
  tab: string;
}

export const AIR_STEP_MS = 40_000;
/** a view with fewer bubbles looks empty */
const MIN_COINS = 6;
const ORDER: PresetId[] = ['top100', 'hot', 'gainers', 'trending', 'l1', 'losers', 'quantum', 'ai', 'meme', 'watchlist'];

/** the next view: filter and period change in turn, one at a time, so the eye can follow */
export function nextAirView(cur: AirView, step: number, tabs: string[], count: (p: PresetId) => number): AirView {
  if (step % 2 && tabs.length > 1) return { ...cur, tab: tabs[(tabs.indexOf(cur.tab) + 1) % tabs.length] };
  const at = ORDER.indexOf(cur.preset);
  for (let i = 1; i <= ORDER.length; i++) {
    const p = ORDER[(at + i) % ORDER.length];
    if (p === 'top100' || count(p) >= MIN_COINS) return { ...cur, preset: p };
  }
  return cur;
}

export function useAir(tabs: string[], count: (p: PresetId) => number, hold: boolean) {
  const [view, setView] = useState<AirView | null>(null);
  const on = view !== null;
  const latest = useRef({ tabs, count, hold });
  latest.current = { tabs, count, hold };

  const start = useCallback((from: AirView) => {
    setView(from);
    // iPhones have no full screen for pages: the controls hide all the same
    void document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);
  const stop = useCallback(() => {
    setView(null);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    if (!on) return;
    let step = 0;
    const timer = window.setInterval(() => {
      const l = latest.current;
      if (l.hold || document.visibilityState !== 'visible') return;
      const s = step++;
      setView((v) => v && nextAirView(v, s, l.tabs, l.count));
    }, AIR_STEP_MS);

    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const wake = async () => {
      try {
        if (document.visibilityState !== 'visible') return;
        const l = await navigator.wakeLock?.request('screen');
        if (gone) void l?.release();
        else lock = l ?? null;
      } catch {
        /* low battery or not supported */
      }
    };
    void wake();
    const onFs = () => !document.fullscreenElement && stop();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !latest.current.hold && stop();
    document.addEventListener('visibilitychange', wake);
    document.addEventListener('fullscreenchange', onFs);
    window.addEventListener('keydown', onKey);
    return () => {
      gone = true;
      window.clearInterval(timer);
      void lock?.release().catch(() => {});
      document.removeEventListener('visibilitychange', wake);
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('keydown', onKey);
    };
  }, [on, stop]);

  return { view, start, stop };
}
