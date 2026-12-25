import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { Coin } from '../types/market';
import { CHARGE_MS, type BubbleEngine } from '../canvas/engine';
import { getPalette } from '../canvas/colors';
import { images } from '../canvas/imageCache';
import { Fireworks, planShow } from '../fx/fireworks';
import { sound } from '../fx/sound';
import { formatPct } from '../lib/format';
import { useI18n } from '../i18n';
import { cx } from './ui';

export interface FxHandle {
  /** false when the coin has no bubble on the field right now */
  play: (coin: Coin, pct: number, withSound: boolean) => boolean;
}

/** a show, the pause after it included, ms */
export const SHOW_MS = CHARGE_MS + 7000;

interface Caption {
  key: number;
  symbol: string;
  pct: number;
}

/** Sharp moves over the whole screen: a rise bursts into fireworks and coins, a fall sends one quiet wave. */
export function FxLayer({ ref, engineRef }: { ref: Ref<FxHandle>; engineRef: { current: BubbleEngine | null } }) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const show = useRef<Fireworks | null>(null);
  const [caption, setCaption] = useState<Caption | null>(null);

  useEffect(() => {
    const f = new Fireworks(canvasRef.current!);
    show.current = f;
    return () => f.destroy();
  }, []);

  useEffect(() => {
    if (!caption) return;
    const timer = window.setTimeout(() => setCaption(null), 5300);
    return () => window.clearTimeout(timer);
  }, [caption]);

  useImperativeHandle(ref, () => ({
    play(coin, pct, withSound) {
      const engine = engineRef.current;
      const at = engine?.locate(coin.id);
      if (!engine || !at) return false;
      const say = () => setCaption({ key: Date.now(), symbol: coin.symbol, pct });
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (pct < 0) {
        engine.glimmer(coin.id, -1);
        if (!calm) {
          engine.shock(coin.id, 4);
          show.current?.wave(at, getPalette().down.join());
        }
        if (withSound) sound.fall();
        say();
        return true;
      }
      const plan = planShow(pct);
      if (calm) {
        if (withSound) sound.win({ ...plan, shots: [] });
        say();
        return true;
      }
      if (withSound) sound.charge(CHARGE_MS);
      return engine.explode(coin.id, (spot) => {
        show.current?.celebrate(spot, plan, coin.image ? images.get(coin.image) : null);
        if (withSound) sound.win(plan);
        say();
      });
    },
  }));

  return (
    <div className="pointer-events-none fixed inset-0 z-[55] overflow-hidden" aria-live="polite">
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      {caption && (
        <div key={caption.key} className="fx-caption absolute inset-x-0 top-[30%] flex flex-col items-center px-4 text-center" data-testid="fx-caption">
          <span className={cx('text-[clamp(34px,9vw,96px)] leading-none font-extrabold tracking-tight tabular-nums', caption.pct > 0 ? 'fx-gold' : 'text-down-ink')}>
            {caption.symbol} <CountUp to={caption.pct} />
          </span>
          <span className="mt-3 text-[clamp(13px,2.2vw,22px)] font-semibold text-white/85 [text-shadow:0_2px_12px_rgb(0_0_0/0.8)]">{t('fx.window')}</span>
        </div>
      )}
    </div>
  );
}

/** the number runs up to its value, like a jackpot counter */
function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, now - t0) / 1100);
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <span dir="ltr">{formatPct(v)}</span>;
}
