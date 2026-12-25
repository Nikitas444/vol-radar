import { useEffect, useMemo, useRef, useState } from 'react';
import type { Coin, Timeframe } from '../types/market';
import { TF_LABEL } from '../lib/constants';
import { changeClass, formatCompact, formatPct, formatPrice, formatRatio } from '../lib/format';
import { hotReason, volRatio } from '../lib/metrics';
import { fetchChart, type ChartDays, type PricePoint } from '../lib/api';
import { quantumEta, quantumInfo } from '../lib/quantum';
import { useI18n } from '../i18n';
import { CoinLogo } from './SearchBox';
import { PriceChart } from './PriceChart';
import { cx, Icon, Segmented } from './ui';

interface Props {
  coin: Coin;
  tf: Timeframe;
  starred: boolean;
  /** place in CoinGecko's trending searches, null when not trending */
  trendPos: number | null;
  onToggleStar: () => void;
  onClose: () => void;
}

const RANGES: { days: ChartDays; label: string }[] = [
  { days: 1, label: '24H' },
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
  { days: 365, label: '1Y' },
];
const TF_DAYS: Record<Timeframe, ChartDays> = {
  '15m': 1,
  '30m': 1,
  '1h': 1,
  '6h': 1,
  '12h': 1,
  '24h': 1,
  '7d': 7,
  '14d': 30,
  '30d': 30,
  '1y': 365,
};
const TILE_TFS: Timeframe[] = ['15m', '1h', '24h', '7d', '30d', '1y'];

/** 7d sparkline as chart points — used when no real history is available (mock / fallback provider) */
function sparkPoints(coin: Coin): PricePoint[] {
  const n = coin.sparkline.length;
  const end = Date.now();
  return coin.sparkline.map((v, i) => [end - (n - 1 - i) * ((7 * 86_400_000) / Math.max(1, n - 1)), v]);
}

type ChartState = { key: string; points: PricePoint[]; approx: boolean } | { key: string; error: true };

/** Coin details: big price chart, converter, changes and stats. Centered panel on desktop, sheet on phones. */
export function CoinPanel({ coin, tf, starred, trendPos, onToggleStar, onClose }: Props) {
  const { t } = useI18n();
  const [days, setDays] = useState<ChartDays>(TF_DAYS[tf]);
  const [chart, setChart] = useState<ChartState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [dragY, setDragY] = useState(0);
  const startY = useRef<number | null>(null);
  const hot = hotReason(coin);
  const ratio = volRatio(coin);
  const key = `${coin.id}:${days}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const ac = new AbortController();
    const fallback = (): ChartState =>
      days === 7 && coin.sparkline.length > 1 ? { key, points: sparkPoints(coin), approx: coin.sparklineSynthetic } : { key, error: true };
    if (!coin.geckoId || coin.id.startsWith('mock-')) {
      setChart(fallback());
      return;
    }
    fetchChart(coin.geckoId, days, ac.signal)
      .then((points) => {
        // pin the last point to the live price so chart and header agree
        const pts = points.length > 1 ? [...points.slice(0, -1), [Date.now(), coin.price] as PricePoint] : points;
        setChart(pts.length > 1 ? { key, points: pts, approx: false } : fallback());
      })
      .catch(() => !ac.signal.aborted && setChart(fallback()));
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const ready = chart && chart.key === key ? chart : null;
  const rangeChange = ready && !('error' in ready) ? (ready.points[ready.points.length - 1][1] / ready.points[0][1] - 1) * 100 : null;
  const spark = coin.sparkline;
  // the series comes with a delay of hours: today's price may already be the new high or low
  const lo7 = spark.length ? Math.min(...spark, coin.price) : null;
  const hi7 = spark.length ? Math.max(...spark, coin.price) : null;

  const cgUrl = coin.geckoId
    ? `https://www.coingecko.com/en/coins/${coin.geckoId}`
    : `https://www.coingecko.com/en/search?query=${encodeURIComponent(coin.symbol)}`;
  const quantum = quantumInfo(coin);
  const eta = quantum && quantumEta(quantum);
  const tvUrl = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(`CRYPTO:${coin.symbol}USD`)}`;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center md:items-center md:p-4" role="dialog" aria-modal="true" aria-label={t('drawer.aria', { name: coin.name })}>
      <button type="button" aria-label={t('close')} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
      <section
        className="animate-sheet-in relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/[0.08] bg-[#151515] shadow-2xl md:h-[min(720px,calc(100dvh-32px))] md:max-h-none md:w-[min(1120px,100%)] md:rounded-2xl"
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
      >
        {/* swipe-down handle (phones) */}
        <div
          className="flex shrink-0 cursor-grab justify-center pt-2.5 pb-1 md:hidden"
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

        {/* top bar */}
        <header className="flex shrink-0 items-center gap-2.5 border-b border-[#222] px-4 py-2.5 md:gap-3 md:py-3">
          <CoinLogo coin={coin} size={32} />
          <div className="min-w-0 flex-1 md:flex-none">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-[17px] font-bold text-white">{coin.name}</h2>
              <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-semibold text-slate-400 tabular-nums">#{coin.rank}</span>
              {trendPos !== null && (
                <span title={t('trend.hint')} className="shrink-0 rounded-md bg-hot/10 px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-hot tabular-nums">
                  🔥 {t('trend.badge', { n: trendPos })}
                </span>
              )}
            </div>
            <div className="text-[12px] font-semibold text-slate-500">{coin.symbol}</div>
          </div>
          <button
            type="button"
            onClick={onToggleStar}
            aria-pressed={starred}
            title={starred ? t('watch.in') : t('watch.add')}
            className={cx(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-semibold transition-colors',
              starred ? 'border-amber-300/40 bg-amber-300/15 text-amber-200' : 'border-white/10 text-slate-300 hover:bg-white/[0.06] hover:text-white',
            )}
          >
            <Icon.Star filled={starred} width={16} height={16} />
            <span className="hidden lg:inline">{starred ? t('watch.in') : t('watch.add')}</span>
          </button>
          <div className="hidden flex-1 md:block" />
          <div className="hidden items-baseline gap-2 md:flex">
            <span className="text-xl font-bold text-white tabular-nums">{formatPrice(coin.price)}</span>
            <span className={cx('text-sm font-bold tabular-nums', changeClass(coin.change[tf]))}>
              {formatPct(coin.change[tf], 2)} <span className="text-[11px] text-slate-500">{TF_LABEL[tf]}</span>
            </span>
          </div>
          <div className="hidden items-center gap-1 md:flex">
            <ExtLink href={cgUrl}>CoinGecko</ExtLink>
            <ExtLink href={tvUrl}>TradingView</ExtLink>
          </div>
          <button type="button" onClick={onClose} aria-label={t('close')} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
            <Icon.X />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:grid md:grid-cols-[340px_1fr] md:overflow-hidden">
          {/* chart — first on phones */}
          {/* phones: the sections keep their height and the sheet scrolls (a shrunken section let the chart spill over the tiles) */}
          <div className="order-1 flex shrink-0 flex-col gap-2 p-4 pb-2 md:order-2 md:min-h-0 md:shrink md:p-4">
            <div className="flex items-center justify-between gap-2 md:hidden">
              <span className="text-2xl font-bold text-white tabular-nums">{formatPrice(coin.price)}</span>
              <span className={cx('text-sm font-bold tabular-nums', changeClass(coin.change[tf]))}>
                {formatPct(coin.change[tf], 2)} <span className="text-[11px] text-slate-500">{TF_LABEL[tf]}</span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Segmented
                ariaLabel={t('chart.aria')}
                size="sm"
                value={String(days)}
                onChange={(v) => setDays(Number(v) as ChartDays)}
                options={RANGES.map((r) => ({ value: String(r.days), label: r.label }))}
              />
              <span className="flex items-center gap-2 text-[12px] font-semibold tabular-nums">
                {ready && 'approx' in ready && ready.approx && (
                  <span className="text-slate-500" title={t('drawer.approxHint')}>
                    {t('drawer.approx')}
                  </span>
                )}
                {rangeChange !== null && <span className={changeClass(rangeChange)}>{formatPct(rangeChange, 2)}</span>}
              </span>
            </div>
            <div className="relative h-64 shrink-0 md:h-auto md:min-h-0 md:flex-1">
              {ready && !('error' in ready) ? (
                <PriceChart points={ready.points} days={days} />
              ) : (
                <div className="flex h-full items-center justify-center text-[13px] text-slate-500">
                  {ready ? (
                    <span className="flex flex-col items-center gap-2">
                      {t('chart.error')}
                      <button
                        type="button"
                        onClick={() => {
                          setChart(null);
                          setAttempt((a) => a + 1);
                        }}
                        className="rounded-lg bg-white/10 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-white/15"
                      >
                        {t('state.retry')}
                      </button>
                    </span>
                  ) : (
                    <span className="animate-pulse">{t('chart.loading')}</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* details */}
          <aside className="order-2 flex shrink-0 flex-col gap-3 p-4 pt-2 md:order-1 md:shrink md:overflow-y-auto md:border-e md:border-[#222] md:pt-4">
            <div className="grid grid-cols-3 gap-1.5">
              {(TILE_TFS.includes(tf) ? TILE_TFS : [...TILE_TFS.slice(0, 5), tf]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDays(TF_DAYS[k])}
                  className={cx(
                    'rounded-xl border px-1 py-2 text-center transition-colors',
                    k === tf ? 'border-white/20 bg-white/[0.06]' : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05]',
                  )}
                >
                  <div className="text-[10px] font-semibold text-slate-500">{TF_LABEL[k]}</div>
                  <div className={cx('text-[13px] font-bold tabular-nums', changeClass(coin.change[k]))}>{formatPct(coin.change[k])}</div>
                </button>
              ))}
            </div>

            <Converter coin={coin} />

            {hot && (
              <div className="flex items-center gap-2 rounded-xl border border-hot/30 bg-hot/10 px-3 py-2 text-[12px] font-semibold text-hot">
                <Icon.Flame width={14} height={14} /> {t('hot.mover', { r: hot })}
              </div>
            )}

            <dl className="divide-y divide-[#222] rounded-xl border border-white/[0.06] text-[13px]">
              <Row label={t('stat.rank')} value={`#${coin.rank}`} />
              <Row label={t('stat.marketCap')} value={formatCompact(coin.marketCap)} />
              <Row label={t('stat.volume')} value={formatCompact(coin.volume24h)} />
              <Row label={t('stat.ratio')} value={formatRatio(ratio)} accent={ratio > 0.25} hint={t('stat.ratioHint')} />
              {lo7 !== null && hi7 !== null && <Row label={t('stat.range7d')} value={`${formatPrice(lo7)} – ${formatPrice(hi7)}`} />}
              {quantum && (
                <div className="flex items-center justify-between gap-3 border-t border-[#222] px-3 py-2.5 text-[13px]" data-testid="quantum-row">
                  <dt className="text-slate-400">{t('quantum.title')}</dt>
                  <dd className="text-end font-semibold">
                    <span className={quantum.stage === 'live' ? 'text-up-ink' : 'text-slate-300'}>
                      {quantum.stage === 'live' ? t(quantum.native ? 'quantum.native' : 'quantum.opt') : eta ? t('quantum.eta', { q: eta }) : t('quantum.test')}
                    </span>{' '}
                    <a href={quantum.source} target="_blank" rel="noopener noreferrer" className="font-medium text-slate-500 underline underline-offset-2 hover:text-white">
                      {t('quantum.source')}
                    </a>
                  </dd>
                </div>
              )}
            </dl>

            <div className="grid grid-cols-2 gap-2 md:hidden">
              <ExtLink href={cgUrl} block>
                CoinGecko
              </ExtLink>
              <ExtLink href={tvUrl} block>
                TradingView
              </ExtLink>
            </div>
            <div className="h-[env(safe-area-inset-bottom)] md:hidden" />
          </aside>
        </div>
      </section>
    </div>
  );
}

function Converter({ coin }: { coin: Coin }) {
  const { t } = useI18n();
  const [amount, setAmount] = useState('1');
  const [usdText, setUsdText] = useState<string | null>(null);
  const parse = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'));
  const usd = useMemo(() => {
    const a = parse(amount);
    return Number.isFinite(a) ? a * coin.price : NaN;
  }, [amount, coin.price]);
  const plain = (n: number) => (Number.isFinite(n) ? String(Number(n.toPrecision(n >= 1 ? 10 : 6))) : '');

  return (
    <div>
      <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{t('convert')}</div>
      <div className="flex items-center gap-1.5">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 focus-within:border-white/25">
          <span className="text-[12px] font-bold text-slate-400">{coin.symbol}</span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setUsdText(null);
            }}
            className="w-full min-w-0 bg-transparent text-end text-[15px] font-semibold text-white tabular-nums focus:outline-none"
          />
        </label>
        <span className="text-slate-600">⇄</span>
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 focus-within:border-white/25">
          <span className="text-[12px] font-bold text-slate-400">USD</span>
          <input
            inputMode="decimal"
            value={usdText ?? plain(usd)}
            onChange={(e) => {
              setUsdText(e.target.value);
              const v = parse(e.target.value);
              if (Number.isFinite(v) && coin.price > 0) setAmount(plain(v / coin.price));
            }}
            className="w-full min-w-0 bg-transparent text-end text-[15px] font-semibold text-white tabular-nums focus:outline-none"
          />
        </label>
      </div>
    </div>
  );
}

function Row({ label, value, accent, hint }: { label: string; value: string; accent?: boolean; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5" title={hint}>
      <dt className="text-slate-400">{label}</dt>
      <dd className={cx('text-end font-semibold tabular-nums', accent ? 'text-hot' : 'text-slate-100')}>{value}</dd>
    </div>
  );
}

function ExtLink({ href, children, block }: { href: string; children: string; block?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 text-[12px] font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white',
        block ? 'h-10 rounded-xl text-[13px]' : 'h-9 px-2.5',
      )}
    >
      {children} <Icon.External width={12} height={12} />
    </a>
  );
}
