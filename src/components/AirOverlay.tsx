import { useEffect, useState } from 'react';
import { useNow } from '../hooks/useNow';
import { getLocale, useI18n } from '../i18n';
import { changeClass, formatAvg } from '../lib/format';
import { cx, Icon } from './ui';

/** What stays on screen «on air»: what is shown, the clock, and a way out that appears when the pointer moves. */
export function AirOverlay({ title, period, avg, onExit }: { title: string; period: string; avg: number | null; onExit: () => void }) {
  const { t } = useI18n();
  const now = useNow(1000);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 3000);
    };
    wake();
    window.addEventListener('pointermove', wake);
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('air-idle', idle);
    return () => document.documentElement.classList.remove('air-idle');
  }, [idle]);
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-baseline gap-2.5 text-[15px] font-bold text-white/85 sm:text-lg" data-testid="air-title">
          <img src="/favicon.svg" alt="" width={20} height={20} className="self-center" />
          <span className="text-slate-500">{period}</span>
          {title}
          <span className={cx('tabular-nums', changeClass(avg))}>{formatAvg(avg)}</span>
        </div>
        <div className="text-[15px] font-semibold text-slate-500 tabular-nums sm:text-lg">{new Date(now).toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' })}</div>
      </div>
      <button
        type="button"
        onClick={onExit}
        className={cx(
          'glass absolute end-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-slate-200 transition-opacity duration-500 focus-visible:opacity-100',
          idle && 'opacity-0',
        )}
      >
        <Icon.X /> {t('air.exit')}
      </button>
    </>
  );
}
