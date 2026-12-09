import { useEffect, useRef, useState } from 'react';
import type { Coin, Timeframe } from '../types/market';
import { TF_LABEL, TIMEFRAMES } from '../lib/constants';
import { changeClass, formatCompact, formatPct, formatPrice, formatRatio } from '../lib/format';
import { hotReason, volRatio } from '../lib/metrics';
import { Sparkline } from './Sparkline';
import { CoinLogo } from './SearchBox';
import { cx, Icon } from './ui';

interface Props {
  coin: Coin;
  tf: Timeframe;
  starred: boolean;
  onToggleStar: () => void;
  onClose: () => void;
}

export function CoinDrawer({ coin, tf, starred, onToggleStar, onClose }: Props) {
  const [dragY, setDragY] = useState(0);
  const startY = useRef<number | null>(null);
  const hot = hotReason(coin);
  const ratio = volRatio(coin);
  const cgUrl = coin.geckoId
    ? `https://www.coingecko.com/en/coins/${coin.geckoId}`
    : `https://www.coingecko.com/en/search?query=${encodeURIComponent(coin.symbol)}`;
  const tvUrl = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(`CRYPTO:${coin.symbol}USD`)}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={`${coin.name} details`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/45 md:bg-black/25" />
      <aside
        className="glass animate-sheet-in absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:inset-x-auto md:top-3 md:right-3 md:bottom-3 md:max-h-none md:w-[380px] md:rounded-2xl md:animate-drawer-in"
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
      >
        {/* swipe-down handle (mobile) */}
        <div
          className="-mx-4 -mt-4 mb-2 flex cursor-grab justify-center pt-2.5 pb-2 md:hidden"
          onTouchStart={(e) => (startY.current = e.touches[0].clientY)}
          onTouchMove={(e) => startY.current !== null && setDragY(Math.max(0, e.touches[0].clientY - startY.current))}
          onTouchEnd={() => {
            if (dragY > 90) onClose();
            setDragY(0);
            startY.current = null;
          }}
        >
          <span className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        <div className="flex items-start gap-3">
          <CoinLogo coin={coin} size={44} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-lg font-bold text-white">{coin.name}</h2>
              <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-semibold text-slate-400">#{coin.rank}</span>
            </div>
            <div className="text-[13px] font-semibold text-slate-500">{coin.symbol}</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2.5 text-slate-400 hover:bg-white/10 hover:text-white">
            <Icon.X />
          </button>
        </div>

        <div className="mt-4 flex items-end justify-between gap-2">
          <div className="text-3xl font-bold tracking-tight text-white tabular-nums">{formatPrice(coin.price)}</div>
          <div className={cx('pb-1 text-base font-bold tabular-nums', changeClass(coin.change[tf]))}>
            {formatPct(coin.change[tf], 2)} <span className="text-xs text-slate-500">{TF_LABEL[tf]}</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5">
          {TIMEFRAMES.map((t) => (
            <div key={t} className={cx('glass-inset rounded-xl px-2 py-2 text-center', t === tf && 'ring-1 ring-up/60')}>
              <div className="text-[10px] font-semibold text-slate-500">{TF_LABEL[t]}</div>
              <div className={cx('text-[13px] font-bold tabular-nums', changeClass(coin.change[t]))}>{formatPct(coin.change[t])}</div>
            </div>
          ))}
        </div>

        <div className="glass-inset mt-3 rounded-xl p-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>7D PRICE</span>
            {coin.sparklineSynthetic && <span title="Interpolated from % changes — the fallback provider has no history">approx.</span>}
          </div>
          <Sparkline data={coin.sparkline} />
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-1.5 text-[13px]">
          <Stat label="Market Cap" value={formatCompact(coin.marketCap)} />
          <Stat label="Volume 24h" value={formatCompact(coin.volume24h)} />
          <Stat
            label="Vol / MCap"
            value={formatRatio(ratio)}
            accent={ratio > 0.25}
            hint="Turnover: share of market cap traded in 24h. Above 25% is anomalous."
          />
          <Stat label="Rank" value={`#${coin.rank}`} />
        </dl>

        {hot && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-hot/30 bg-hot/10 px-3 py-2 text-[12px] font-semibold text-hot">
            <Icon.Flame width={14} height={14} /> Hot mover — {hot}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={onToggleStar}
            className={cx(
              'inline-flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors',
              starred
                ? 'border-amber-300/40 bg-amber-300/15 text-amber-200 hover:bg-amber-300/20'
                : 'border-white/10 bg-white/[0.05] text-white hover:bg-white/10',
            )}
          >
            <Icon.Star filled={starred} /> {starred ? 'In Watchlist' : 'Add to Watchlist'}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <ExtLink href={cgUrl}>CoinGecko</ExtLink>
            <ExtLink href={tvUrl}>TradingView</ExtLink>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Stat({ label, value, accent, hint }: { label: string; value: string; accent?: boolean; hint?: string }) {
  return (
    <div className="glass-inset rounded-xl px-3 py-2" title={hint}>
      <dt className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className={cx('font-semibold tabular-nums', accent ? 'text-hot' : 'text-slate-100')}>{value}</dd>
    </div>
  );
}

function ExtLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] text-[13px] font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white"
    >
      {children} <Icon.External width={13} height={13} />
    </a>
  );
}
