import type { DataProvider, DataSource } from '../types/market';
import { timeAgo } from '../lib/format';
import { useNow } from '../hooks/useNow';
import { cx, Icon } from './ui';

interface Props {
  updatedAt: number | null;
  source: DataSource | null;
  provider: DataProvider | null;
  note?: string;
  loading: boolean;
  error: string | null;
  cooldownUntil: number;
  onRefresh: () => void;
}

const SOURCE_STYLE: Record<DataSource, { dot: string; label: string }> = {
  live: { dot: 'bg-up', label: 'LIVE' },
  cached: { dot: 'bg-sky-400', label: 'CACHED' },
  fallback: { dot: 'bg-amber-400', label: 'FALLBACK' },
  mock: { dot: 'bg-fuchsia-400', label: 'DEMO DATA' },
};

const PROVIDER_LABEL: Record<DataProvider, string> = {
  coingecko: 'CoinGecko',
  coinpaprika: 'CoinPaprika',
  mock: 'generator',
};

export function FreshnessBadge(p: Props) {
  const now = useNow(1000);
  const cooldown = Math.max(0, Math.ceil((p.cooldownUntil - now) / 1000));
  const age = p.updatedAt ? now - p.updatedAt : null;
  const stale = age !== null && age > 3 * 60_000;
  const style = p.source ? SOURCE_STYLE[p.source] : null;

  return (
    <div
      className="glass pointer-events-auto flex h-10 items-center gap-2 rounded-xl pr-1 pl-3"
      title={[p.provider ? `Source: ${PROVIDER_LABEL[p.provider]}` : '', p.note ?? '', p.error ? `Last error: ${p.error}` : '']
        .filter(Boolean)
        .join('\n')}
    >
      <span className="relative flex h-2 w-2">
        {style && p.source === 'live' && <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-60', style.dot)} />}
        <span className={cx('relative inline-flex h-2 w-2 rounded-full', p.error && !p.updatedAt ? 'bg-down' : (style?.dot ?? 'bg-slate-500'))} />
      </span>
      <div className="leading-tight">
        <div className={cx('text-[12px] font-semibold tabular-nums', stale ? 'text-amber-300' : 'text-slate-200')}>
          {age === null ? (p.error ? 'Offline' : 'Loading…') : `Updated ${timeAgo(age)}`}
        </div>
        <div className="text-[10px] font-semibold tracking-wider text-slate-500">
          {style ? style.label : '—'}
          {p.provider && p.provider !== 'mock' && ` · ${PROVIDER_LABEL[p.provider]}`}
        </div>
      </div>
      <button
        type="button"
        onClick={p.onRefresh}
        disabled={cooldown > 0 || p.loading}
        aria-label={cooldown > 0 ? `Refresh available in ${cooldown}s` : 'Refresh now'}
        title={cooldown > 0 ? `Refresh available in ${cooldown}s` : 'Refresh now'}
        className="ml-1 inline-flex h-10 min-w-10 sm:h-8 sm:min-w-8 items-center justify-center gap-1 rounded-lg px-2 text-slate-300 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:text-slate-600 disabled:hover:bg-transparent"
      >
        <Icon.Refresh width={14} height={14} className={cx(p.loading && 'animate-spin')} />
        {cooldown > 0 && <span className="text-[11px] font-semibold tabular-nums">{cooldown}s</span>}
      </button>
    </div>
  );
}
