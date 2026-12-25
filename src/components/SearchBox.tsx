import { useEffect, useMemo, useState, type RefObject } from 'react';
import type { Coin, Timeframe } from '../types/market';
import { changeClass, formatPct, formatPrice } from '../lib/format';
import { searchCoins } from '../lib/metrics';
import { loadSearchIndex, searchMarket } from '../lib/api';
import { needsDisc, supportsCors } from '../canvas/imageCache';
import { useI18n } from '../i18n';
import { cx, Icon } from './ui';

interface Props {
  coins: Coin[];
  query: string;
  tf: Timeframe;
  onQuery: (q: string) => void;
  onPick: (coin: Coin) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  className?: string;
  /** called when the field loses focus with an empty query (used to collapse it on phones) */
  onBlurEmpty?: () => void;
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export function SearchBox({ coins, query, tf, onQuery, onPick, inputRef, className, onBlurEmpty }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [index, setIndex] = useState<Coin[] | null>(null);
  const [remote, setRemote] = useState<{ q: string; coins: Coin[] } | null>(null);
  const q = query.trim().toLowerCase();

  // top-1000 index, fetched once when the user starts searching
  useEffect(() => {
    if (!q || index) return;
    let alive = true;
    void loadSearchIndex().then((coins) => alive && coins.length && setIndex(coins));
    return () => {
      alive = false;
    };
  }, [q, index]);

  // loaded coins first (fresh prices, sparkline), then index coins that aren't loaded
  const local = useMemo(() => {
    if (!q) return [];
    const loaded = new Set(coins.map((c) => c.id));
    const pool = index ? coins.concat(index.filter((c) => !loaded.has(c.id))) : coins;
    return searchCoins(pool, query, 8);
  }, [coins, index, query, q]);

  // whole-market fallback (debounced) — only when nothing in the top 1000 matches
  const needRemote = q.length >= 3 && index !== null && local.length === 0;
  useEffect(() => {
    if (!needRemote) return;
    const ac = new AbortController();
    const timer = window.setTimeout(() => {
      searchMarket(q, ac.signal)
        .then((found) => setRemote({ q, coins: found }))
        .catch(() => !ac.signal.aborted && setRemote({ q, coins: [] }));
    }, 300);
    return () => {
      window.clearTimeout(timer);
      ac.abort();
    };
  }, [q, needRemote]);

  const remoteCoins = needRemote && remote?.q === q ? remote.coins : null;
  const searching = (!!q && index === null) || (needRemote && !remoteCoins);
  const results = local.length ? local : (remoteCoins ?? []);

  const pick = (c: Coin) => {
    onPick(c);
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div className={cx('relative', className)}>
      <label className="glass-inset flex h-10 items-center gap-2 rounded-xl px-3 text-slate-400 focus-within:text-slate-200 focus-within:ring-1 focus-within:ring-up/60 sm:h-9">
        <Icon.Search />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            onQuery(e.target.value);
            setOpen(true);
            setCursor(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() =>
            window.setTimeout(() => {
              setOpen(false);
              if (!inputRef.current?.value) onBlurEmpty?.();
            }, 120)
          }
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setCursor((c) => Math.min(c + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setCursor((c) => Math.max(c - 1, 0));
            } else if (e.key === 'Enter' && results[cursor]) {
              pick(results[cursor]);
            } else if (e.key === 'Escape') {
              onQuery('');
              inputRef.current?.blur();
            }
          }}
          placeholder={t('search.placeholder')}
          aria-label={t('search.aria')}
          className="w-full min-w-0 bg-transparent text-base sm:text-[13px] text-white placeholder:text-slate-500 focus:outline-none"
          spellCheck={false}
          autoComplete="off"
        />
        {query ? (
          <button
            type="button"
            aria-label={t('search.clear')}
            onClick={() => {
              onQuery('');
              inputRef.current?.focus();
            }}
            className="text-slate-500 hover:text-white"
          >
            <Icon.X width={14} height={14} />
          </button>
        ) : (
          <kbd className="hidden whitespace-nowrap rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 sm:block">
            {isMac ? '⌘' : 'Ctrl'} K
          </kbd>
        )}
      </label>

      {open && query && (
        <div className="glass absolute top-11 right-0 left-0 z-50 overflow-hidden rounded-xl py-1 sm:min-w-72">
          {results.length === 0 && (
            <div className="px-3 py-2.5 text-[13px] text-slate-500">{searching ? t('search.searching') : t('search.none', { q: query })}</div>
          )}
          {results.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(c)}
              onMouseEnter={() => setCursor(i)}
              className={cx('flex w-full items-center gap-2.5 px-3 py-2 text-start', i === cursor && 'bg-white/[0.07]')}
            >
              <span className="w-8 shrink-0 text-end text-[11px] font-semibold text-slate-500 tabular-nums">{c.rank}</span>
              <CoinLogo coin={c} size={22} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-white">{c.symbol}</span>
                <span className="block truncate text-[11px] text-slate-500">{c.name}</span>
              </span>
              <span className="text-end tabular-nums">
                <span className="block text-[12px] text-slate-300">{formatPrice(c.price)}</span>
                <span className={cx('block text-[11px] font-semibold', changeClass(c.change[tf]))}>{formatPct(c.change[tf])}</span>
              </span>
            </button>
          ))}
          {searching && results.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 text-[11px] text-slate-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-500" /> {t('search.searching')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CoinLogo({ coin, size }: { coin: Coin; size: number }) {
  const [failed, setFailed] = useState(false);
  const [disc, setDisc] = useState(false);
  if (!coin.image || failed) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-slate-700 font-bold text-white"
        style={{ width: size, height: size, fontSize: size * 0.36 }}
      >
        {coin.symbol.slice(0, 3)}
      </span>
    );
  }
  return (
    <img
      src={coin.image}
      // same request mode as the canvas loader, so the shared HTTP cache stays CORS-clean
      crossOrigin={supportsCors(coin.image) ? 'anonymous' : undefined}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      onLoad={(e) => setDisc(needsDisc(e.currentTarget))}
      className={cx('shrink-0 rounded-full', disc ? 'bg-[#e6e9ee] ring-1 ring-[#e6e9ee]' : 'bg-white/5')}
      style={{ width: size, height: size }}
    />
  );
}
