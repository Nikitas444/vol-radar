import { useEffect, useState, type RefObject } from 'react';
import type { Coin, Sentiment, Timeframe, ViewMode } from '../types/market';
import { TF_LABEL, VIEW_LABEL } from '../lib/constants';
import { formatPct } from '../lib/format';
import { SearchBox } from './SearchBox';
import { cx, Icon, IconButton, Segmented } from './ui';

interface Props {
  view: ViewMode;
  onView: (v: ViewMode) => void;
  coins: Coin[];
  query: string;
  onQuery: (q: string) => void;
  onPick: (c: Coin) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  sentiment: Sentiment | null;
  tf: Timeframe;
  onShare: () => void;
  canShare: boolean;
}

const VIEWS: ViewMode[] = ['physics', 'quadrant', 'table'];

export function Header(p: Props) {
  // phones: search hides behind an icon so the bubbles get the screen; it stays open while a query is typed
  const [searchOpen, setSearchOpen] = useState(false);
  const showSearch = searchOpen || p.query.length > 0;
  const { searchRef } = p;
  // focus after the field is actually displayed (focusing a display:none input is a no-op)
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen, searchRef]);
  return (
    <header className="glass pointer-events-auto relative z-30 flex flex-wrap items-center gap-2 rounded-2xl p-2">
      <Brand />
      <SearchBox
        className={cx('order-3 w-full sm:order-none sm:w-64 lg:w-72', showSearch ? 'block' : 'hidden sm:block')}
        onBlurEmpty={() => setSearchOpen(false)}
        coins={p.coins}
        query={p.query}
        tf={p.tf}
        onQuery={p.onQuery}
        onPick={p.onPick}
        inputRef={p.searchRef}
      />
      <Segmented
        ariaLabel="Display mode"
        value={p.view}
        onChange={p.onView}
        options={VIEWS.map((v) => ({
          value: v,
          label: VIEW_LABEL[v],
          title:
            v === 'physics'
              ? 'Bubble physics'
              : v === 'quadrant'
                ? 'Quadrant matrix: price change vs Vol/MCap'
                : 'Sortable table',
        }))}
        className="ml-auto sm:ml-0"
      />
      <div className="hidden flex-1 sm:block" />
      <span className="contents sm:hidden">
        <IconButton
          label="Search"
          onClick={() => setSearchOpen(true)}
          active={showSearch}
        >
          <Icon.Search />
        </IconButton>
      </span>
      {p.sentiment && <MoodPill s={p.sentiment} tf={p.tf} />}
      <IconButton label="Share" onClick={p.onShare} disabled={!p.canShare} showLabel className="max-sm:w-10 max-sm:px-0 max-sm:[&>span]:hidden">
        <Icon.Share />
      </IconButton>
    </header>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 pr-1 pl-1">
      <img src="/favicon.svg" alt="" width={28} height={28} className="rounded-lg" />
      <div className="hidden leading-none min-[440px]:block">
        <div className="text-[15px] font-extrabold tracking-wide text-white">
          VOL<span className="text-up">·</span>RADAR
        </div>
        <div className="mt-0.5 hidden text-[10px] font-medium tracking-wider text-slate-500 uppercase md:block">crypto anomaly radar</div>
      </div>
    </div>
  );
}

function MoodPill({ s, tf }: { s: Sentiment; tf: Timeframe }) {
  const hue = s.index >= 60 ? 'bg-up' : s.index <= 40 ? 'bg-down' : 'bg-slate-400';
  const wc = s.weightedChange[tf];
  return (
    <div
      className="glass-inset hidden h-9 items-center gap-2 rounded-xl px-3 md:flex"
      title={`Market mood index (0–100) from MCap-weighted change of top-50 coins and market breadth.\nBreadth: ${s.breadth}% of top-100 up over 24H.`}
    >
      <span className={cx('h-2 w-2 rounded-full', hue)} />
      <span className="text-[12px] font-semibold text-slate-300">
        Mood <span className="text-white tabular-nums">{s.index}</span> · {s.label}
      </span>
      <span className="h-4 w-px bg-white/10" />
      <span className={cx('text-[12px] font-semibold tabular-nums', wc >= 0 ? 'text-up' : 'text-down')}>
        {TF_LABEL[tf]} {formatPct(wc, 2)}
      </span>
    </div>
  );
}
