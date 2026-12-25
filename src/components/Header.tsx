import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import type { Coin, Sentiment, Timeframe, ViewMode } from '../types/market';
import { TF_LABEL } from '../lib/constants';
import { formatPct } from '../lib/format';
import { useI18n } from '../i18n';
import { SearchBox } from './SearchBox';
import { LangSwitch } from './LangSwitch';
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
  onAir: () => void;
  /** the settings button: here from tablets up, at the bottom of the screen on phones */
  settings: ReactNode;
}

const VIEWS: ViewMode[] = ['physics', 'quadrant', 'table'];

export function Header(p: Props) {
  const { t } = useI18n();
  // phones & tablets (<1024px): search hides behind an icon so the header fits one row; it stays open while a query is typed
  const [searchOpen, setSearchOpen] = useState(false);
  const showSearch = searchOpen || p.query.length > 0;
  const { searchRef } = p;
  // focus after the field is actually displayed (focusing a display:none input is a no-op)
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen, searchRef]);
  // the query was cleared from outside (a coin was opened): fold the empty field away on phones
  useEffect(() => {
    if (!p.query && document.activeElement !== searchRef.current) setSearchOpen(false);
  }, [p.query, searchRef]);
  // Ctrl/⌘+K must also reveal the collapsed field (App focuses it, which is a no-op while hidden)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') setSearchOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    // iPhone: the bar starts well below the status bar — iOS 26 blurs whatever sits right under it
    <header className="bar pointer-events-auto relative z-30 flex flex-wrap items-center gap-1.5 px-2 pt-[calc(0.5rem+env(safe-area-inset-top)*1.3)] pb-2 max-[379px]:gap-1 sm:gap-2 md:px-3">
      <Brand />
      <SearchBox
        className={cx('order-3 w-full lg:order-none lg:w-44 min-[1440px]:w-64 2xl:w-72', showSearch ? 'block' : 'hidden lg:block')}
        onBlurEmpty={() => setSearchOpen(false)}
        coins={p.coins}
        query={p.query}
        tf={p.tf}
        onQuery={p.onQuery}
        onPick={p.onPick}
        inputRef={p.searchRef}
      />
      <Segmented
        ariaLabel={t('view.aria')}
        value={p.view}
        onChange={p.onView}
        options={VIEWS.map((v) => ({ value: v, label: t(`view.${v}`), title: t(`view.${v}.hint`) }))}
        className="max-lg:me-auto"
      />
      <div className="hidden flex-1 lg:block" />
      <span className="contents lg:hidden">
        <IconButton
          label={t('search.open')}
          onClick={() => setSearchOpen(true)}
          active={showSearch}
        >
          <Icon.Search />
        </IconButton>
      </span>
      {p.sentiment && <MoodPill s={p.sentiment} tf={p.tf} />}
      <IconButton label={t('air')} title={t('air.hint')} onClick={p.onAir} showLabel className="max-sm:hidden max-2xl:w-9 max-2xl:px-0 max-2xl:[&>span]:hidden">
        <Icon.Cast />
      </IconButton>
      <span className="contents max-sm:hidden">{p.settings}</span>
      <LangSwitch />
      <IconButton label={t('share')} onClick={p.onShare} disabled={!p.canShare} showLabel className="max-sm:w-10 max-[1439px]:px-0 max-[1439px]:[&>span]:hidden sm:max-[1439px]:w-9">
        <Icon.Share />
      </IconButton>
    </header>
  );
}

function Brand() {
  const { t } = useI18n();
  return (
    // narrow phones: the logo gives way so view switch, search, language and share fit in one row
    <div className="hidden items-center gap-2 pe-1 ps-1 min-[480px]:flex">
      <img src="/favicon.svg" alt="" width={28} height={28} className="rounded-lg" />
      <div className="hidden leading-none md:block">
        <div className="text-[15px] font-extrabold tracking-wide text-white">
          VOL<span className="text-up">·</span>RADAR
        </div>
        <div className="mt-0.5 hidden text-[10px] font-medium tracking-wider text-slate-500 uppercase lg:block">{t('brand.tagline')}</div>
      </div>
    </div>
  );
}

function MoodPill({ s, tf }: { s: Sentiment; tf: Timeframe }) {
  const { t } = useI18n();
  const hue = s.index >= 60 ? 'bg-up' : s.index <= 40 ? 'bg-down' : 'bg-slate-400';
  const wc = s.weightedChange[tf];
  return (
    <div
      className="glass-inset hidden h-9 items-center gap-2 rounded-xl px-3 xl:flex"
      title={`${t('mood.hint', { b: s.breadth })}\n${TF_LABEL[tf]} ${formatPct(wc, 2)}: ${t('mood.note')}`}
    >
      <span className={cx('h-2 w-2 rounded-full', hue)} />
      <span className="text-[12px] font-semibold text-slate-300">
        {t('mood')} <span className="text-white tabular-nums">{s.index}</span> · {t(`mood.${s.label}`)}
      </span>
      <span className="hidden h-4 w-px bg-white/10 2xl:block" />
      <span className={cx('hidden text-[12px] font-semibold tabular-nums 2xl:inline', wc >= 0 ? 'text-up' : 'text-down')}>
        {TF_LABEL[tf]} {formatPct(wc, 2)}
      </span>
    </div>
  );
}
