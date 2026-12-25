import { useMemo, useState } from 'react';
import type { Coin, Timeframe } from '../types/market';
import { TF_LABEL, CORE_TFS } from '../lib/constants';
import { changeClass, formatCompact, formatPct, formatPrice, formatRatio } from '../lib/format';
import { isHot, volRatio } from '../lib/metrics';
import { quantumInfo } from '../lib/quantum';
import { trendPosition, type TrendIndex } from '../lib/trending';
import { CoinLogo } from './SearchBox';
import { useI18n } from '../i18n';
import { cx, Icon } from './ui';

type SortKey = 'rank' | 'price' | Timeframe | 'marketCap' | 'volume' | 'ratio';

interface Props {
  coins: Coin[];
  tf: Timeframe;
  query: string;
  watchlist: ReadonlySet<string>;
  trends: TrendIndex;
  /** rows arrive in a meaningful order (trending: most searched first): keep it until a column is clicked */
  keepOrder?: boolean;
  /** «Quantum-ready» filter: the stage next to the name */
  showQuantum?: boolean;
  onToggleStar: (coin: Coin) => void;
  onSelect: (c: Coin) => void;
  insetTop: number;
}

const value = (c: Coin, k: SortKey): number => {
  switch (k) {
    case 'rank':
      return c.rank;
    case 'price':
      return c.price;
    case 'marketCap':
      return c.marketCap;
    case 'volume':
      return c.volume24h;
    case 'ratio':
      return volRatio(c);
    default:
      return c.change[k] ?? -Infinity;
  }
};

export function CoinTable({ coins, tf, query, watchlist, trends, keepOrder, showQuantum, onToggleStar, onSelect, insetTop }: Props) {
  const { t } = useI18n();
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'rank', desc: false });
  /** a column header was clicked: from then on the visitor's sorting wins over the given order */
  const [sortedByHand, setSortedByHand] = useState(false);
  const given = !!keepOrder && !sortedByHand;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? coins.filter((c) => c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) : coins;
    if (given) return filtered;
    const dir = sort.desc ? -1 : 1;
    return [...filtered].sort((a, b) => (value(a, sort.key) - value(b, sort.key)) * dir || a.rank - b.rank);
  }, [coins, query, sort, given]);

  const th = (key: SortKey, label: string, cls = '') => {
    const active = !given && sort.key === key;
    return (
      <th key={key} className={cx('px-2 py-2.5 font-semibold whitespace-nowrap', cls)} aria-sort={active ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
        <button
          type="button"
          onClick={() => {
            setSortedByHand(true);
            setSort((s) => ({ key, desc: s.key === key && !given ? !s.desc : key !== 'rank' }));
          }}
          className={cx('inline-flex items-center gap-1 hover:text-white', active ? 'text-up' : 'text-slate-500')}
        >
          {label}
          <span className="w-2 text-[9px]">{active ? (sort.desc ? '▼' : '▲') : ''}</span>
        </button>
      </th>
    );
  };

  return (
    <div className="absolute inset-0 overflow-auto px-2 pb-24 md:px-3" style={{ paddingTop: insetTop }}>
      <div className="glass overflow-hidden rounded-2xl">
        <table className="w-full text-[13px] tabular-nums">
          <thead className="sticky top-0 z-10 bg-[#0d1220]/95 text-start text-[11px] tracking-wide uppercase backdrop-blur">
            <tr>
              <th className="w-8 px-1 sm:px-2" aria-label={t('table.watch')} />
              {th('rank', '#', 'w-10 hidden sm:table-cell')}
              <th className="px-2 py-2.5 font-semibold text-slate-500">{t('table.coin')}</th>
              {th('price', t('table.price'), 'text-end')}
              {(CORE_TFS.includes(tf) ? CORE_TFS : [tf, ...CORE_TFS]).map((k) => th(k, TF_LABEL[k], cx('text-end', k !== tf && k !== '24h' && 'hidden sm:table-cell')))}
              {th('marketCap', t('table.mcap'), 'text-end hidden md:table-cell')}
              {th('volume', t('table.vol'), 'text-end hidden lg:table-cell')}
              {th('ratio', t('table.ratio'), 'text-end hidden md:table-cell')}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const starred = watchlist.has(c.symbol);
              const r = volRatio(c);
              return (
                <tr key={c.id} onClick={() => onSelect(c)} className="cursor-pointer border-t border-white/[0.05] hover:bg-white/[0.04]">
                  <td className="px-1 sm:px-2">
                    <button
                      type="button"
                      aria-label={starred ? t('watch.removeSym', { s: c.symbol }) : t('watch.addSym', { s: c.symbol })}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStar(c);
                      }}
                      className={cx('p-2.5 sm:p-1.5', starred ? 'text-amber-300' : 'text-slate-600 hover:text-slate-300')}
                    >
                      <Icon.Star filled={starred} width={14} height={14} />
                    </button>
                  </td>
                  <td className="hidden px-2 text-slate-500 sm:table-cell">{c.rank}</td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2">
                      <CoinLogo coin={c} size={22} />
                      <span className="font-semibold text-white">{c.symbol}</span>
                      <span className="hidden max-w-36 truncate text-slate-500 lg:inline">{c.name}</span>
                      {trendPosition(c, trends) !== null && (
                        <span title={t('trend.badge', { n: trendPosition(c, trends) ?? 0 })} className="text-[11px] font-semibold whitespace-nowrap text-hot tabular-nums">
                          🔥{trendPosition(c, trends)}
                        </span>
                      )}
                      {showQuantum && quantumInfo(c) && (
                        <span className={cx('text-[11px] font-semibold whitespace-nowrap', quantumInfo(c)!.stage === 'live' ? 'text-up-ink' : 'text-slate-500')}>
                          {t(quantumInfo(c)!.stage === 'live' ? 'quantum.live' : 'quantum.testing')}
                        </span>
                      )}
                      {isHot(c) && <Icon.Flame width={12} height={12} className="text-hot" aria-label={t('hot.label')} />}
                    </div>
                  </td>
                  <td className="px-2 text-end text-slate-200">{formatPrice(c.price)}</td>
                  {(CORE_TFS.includes(tf) ? CORE_TFS : [tf, ...CORE_TFS]).map((k) => (
                    <td
                      key={k}
                      className={cx('px-2 text-end font-semibold', changeClass(c.change[k]), k !== tf && k !== '24h' && 'hidden sm:table-cell')}
                    >
                      {formatPct(c.change[k])}
                    </td>
                  ))}
                  <td className="hidden px-2 text-end text-slate-300 md:table-cell">{formatCompact(c.marketCap)}</td>
                  <td className="hidden px-2 text-end text-slate-300 lg:table-cell">{formatCompact(c.volume24h)}</td>
                  <td className={cx('hidden px-2 text-end md:table-cell', r > 0.25 ? 'font-semibold text-hot' : 'text-slate-400')}>
                    {formatRatio(r)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <div className="p-8 text-center text-sm text-slate-500">{t('table.empty')}</div>}
      </div>
    </div>
  );
}
