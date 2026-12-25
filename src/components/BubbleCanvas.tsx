import { useEffect, useRef, useState, type RefObject } from 'react';
import type { CanvasMode, Coin, ColorMode, ContentMetric, SizeMetric, Timeframe } from '../types/market';
import { BubbleEngine } from '../canvas/engine';
import { TF_LABEL } from '../lib/constants';
import { changeClass, formatCompact, formatPct, formatPrice, formatRatio } from '../lib/format';
import { hotReason, volRatio } from '../lib/metrics';
import { CoinLogo } from './SearchBox';
import { useI18n } from '../i18n';
import { cx } from './ui';

interface Props {
  engineRef: RefObject<BubbleEngine | null>;
  coins: Coin[];
  mode: CanvasMode;
  active: boolean;
  tf: Timeframe;
  metric: SizeMetric;
  content: ContentMetric;
  color: ColorMode;
  /** only so a change redraws the field; the colours live in canvas/colors.ts */
  palette: string;
  roomy: boolean;
  frozen: boolean;
  highlight: ReadonlySet<string> | null;
  selectedId: string | null;
  watchlist: ReadonlySet<string>;
  trending: ReadonlySet<string>;
  muted: { ids: ReadonlySet<string>; label: string } | null;
  insetTop: number;
  insetBottom: number;
  onSelect: (coin: Coin) => void;
  /** zoomed in (pinch / wheel / double tap) or back to the whole field */
  onZoom: (zoomed: boolean) => void;
}

export function BubbleCanvas(p: Props) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Coin | null>(null);
  const onSelectRef = useRef(p.onSelect);
  const onZoomRef = useRef(p.onZoom);
  const { engineRef } = p;

  useEffect(() => {
    onSelectRef.current = p.onSelect;
    onZoomRef.current = p.onZoom;
  }, [p.onSelect, p.onZoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BubbleEngine(canvas, {
      onSelect: (c) => onSelectRef.current(c),
      onZoom: (z) => onZoomRef.current(z),
      onHover: (c, x, y) => {
        setHover((prev) => (prev?.id === c?.id ? prev : c));
        const tip = tipRef.current;
        if (tip && c) {
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          const left = x > w - 250 ? x - 236 : x + 16;
          const top = y > h - 190 ? y - 176 : y + 16;
          tip.style.transform = `translate(${Math.max(8, left)}px, ${Math.max(8, top)}px)`;
        }
      },
    });
    engineRef.current = engine;
    if (import.meta.env.DEV) (window as unknown as { __volRadar?: BubbleEngine }).__volRadar = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [engineRef]);

  useEffect(() => {
    engineRef.current?.setData(p.coins);
  }, [engineRef, p.coins]);

  useEffect(() => {
    engineRef.current?.setOptions({
      mode: p.mode,
      active: p.active,
      tf: p.tf,
      metric: p.metric,
      content: p.content,
      color: p.color,
      roomy: p.roomy,
      frozen: p.frozen,
      highlight: p.highlight,
      selectedId: p.selectedId,
      watchlist: p.watchlist,
      trending: p.trending,
      muted: p.muted,
    });
  }, [engineRef, p.mode, p.active, p.tf, p.metric, p.content, p.color, p.roomy, p.frozen, p.highlight, p.selectedId, p.watchlist, p.trending, p.muted]);

  useEffect(() => {
    engineRef.current?.setInsets(p.insetTop, p.insetBottom);
  }, [engineRef, p.insetTop, p.insetBottom]);

  return (
    <div className={cx('absolute inset-0', !p.active && 'invisible')}>
      {/* dir="ltr": axes, numbers and the bubble field keep their orientation on right-to-left pages */}
      <canvas ref={canvasRef} dir="ltr" className="block h-full w-full touch-none select-none" aria-label={t('canvas.aria')} />
      <div
        ref={tipRef}
        className={cx(
          'glass pointer-events-none absolute top-0 left-0 z-10 w-56 rounded-xl p-3 transition-opacity duration-100',
          hover ? 'opacity-100' : 'opacity-0',
        )}
      >
        {hover && <HoverCard coin={hover} tf={p.tf} />}
      </div>
    </div>
  );
}

function HoverCard({ coin, tf }: { coin: Coin; tf: Timeframe }) {
  const { t } = useI18n();
  const hot = hotReason(coin);
  return (
    <>
      <div className="flex items-center gap-2">
        <CoinLogo coin={coin} size={24} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-bold text-white">{coin.name}</div>
          <div className="text-[11px] text-slate-500">
            {coin.symbol} · #{coin.rank}
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-baseline justify-between tabular-nums">
        <span className="text-[15px] font-semibold text-white">{formatPrice(coin.price)}</span>
        <span className={cx('text-[13px] font-bold', changeClass(coin.change[tf]))}>
          {TF_LABEL[tf]} {formatPct(coin.change[tf])}
        </span>
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
        <span className="text-slate-500">{t('table.mcap')}</span>
        <span className="text-end text-slate-300">{formatCompact(coin.marketCap)}</span>
        <span className="text-slate-500">{t('table.vol')}</span>
        <span className="text-end text-slate-300">{formatCompact(coin.volume24h)}</span>
        <span className="text-slate-500">{t('table.ratio')}</span>
        <span className={cx('text-end', hot ? 'font-semibold text-hot' : 'text-slate-300')}>{formatRatio(volRatio(coin))}</span>
      </div>
      {hot && <div className="mt-2 rounded-md bg-hot/10 px-2 py-1 text-[10px] font-semibold text-hot uppercase">{t('hot.label')} · {hot}</div>}
    </>
  );
}
