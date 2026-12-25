import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Sentiment, Timeframe, ViewMode } from '../types/market';
import type { TabConfig } from '../lib/tabs';
import { TabBar } from './TabBar';
import { ALL_RANGE, PAGES, pageRange, TF_LABEL, type Page } from '../lib/constants';
import { PRESET_IDS, presetLabel, type PresetId } from '../lib/presets';
import { formatAvg } from '../lib/format';
import { sitePath, useI18n } from '../i18n';
import { cx, Icon, IconButton } from './ui';
import { anchorFor, Popover, PopoverOption } from './Popover';

export interface GroupStat {
  count: number;
  /** average move over the active tab's period; null while there is nothing to average */
  avg: number | null;
}

interface Props {
  view: ViewMode;
  tabs: TabConfig[];
  activeTab: string;
  onActiveTab: (id: string) => void;
  onTabs: (tabs: TabConfig[], active?: string) => void;
  preset: PresetId;
  onPreset: (p: PresetId) => void;
  groups: Record<PresetId, GroupStat>;
  /** average move of each rank page; null until it is loaded */
  pageAvg: Record<Page, number | null>;
  tf: Timeframe;
  frozen: boolean;
  onFreeze: () => void;
  hideStables: boolean;
  onHideStables: (v: boolean) => void;
  sentiment: Sentiment | null;
  page: Page;
  onPage: (p: Page) => void;
  /** the active filter is not bound to rank pages at all (watchlist, all trending coins) */
  unbounded: boolean;
}

export function ControlBar(p: Props) {
  const { t } = useI18n();
  const canvasView = p.view !== 'table';
  return (
    <div className="bar pointer-events-auto flex flex-col gap-2 px-2 py-2 md:px-3 lg:flex-row lg:items-center">
      {/* left group never shrinks on desktop (long Freeze labels in de/fr); presets scroll instead */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar lg:shrink-0">
        <TabBar tabs={p.tabs} active={p.activeTab} onActive={p.onActiveTab} onTabs={p.onTabs} sentiment={p.sentiment} />
        {canvasView && (
          <span className="hidden sm:contents">
          <IconButton
            label={p.frozen ? t('resume') : t('freeze')}
            onClick={p.onFreeze}
            active={p.frozen}
            showLabel
          >
            {p.frozen ? <Icon.Play width={14} height={14} /> : <Icon.Pause width={14} height={14} />}
          </IconButton>
          </span>
        )}
      </div>

      <div className="hidden h-6 w-px bg-white/10 lg:block" />

      <div className="flex min-w-0 flex-1 items-center gap-1.5">
      <PageSelect page={p.page} onPage={p.onPage} preset={p.preset} unbounded={p.unbounded} avg={p.pageAvg} />
      <PresetRow
        preset={p.preset}
        onPreset={p.onPreset}
        groups={p.groups}
        tf={p.tf}
        hideStables={p.hideStables}
        onHideStables={p.onHideStables}
      />
      </div>
    </div>
  );
}

interface PresetRowProps {
  preset: PresetId;
  onPreset: (p: PresetId) => void;
  groups: Record<PresetId, GroupStat>;
  tf: Timeframe;
  hideStables: boolean;
  onHideStables: (v: boolean) => void;
}

const chipClass = (id: PresetId, active: boolean) =>
  cx(
    'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:h-8 lg:px-2',
    active
      ? 'border-up bg-up text-[#101010]'
      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white',
    id === 'hot' && !active && 'text-hot',
  );

/** «+1,3%» in green or red; dark on the green of an active chip */
function Avg({ v, active = false, className }: { v: number | null; active?: boolean; className?: string }) {
  const tone = active ? 'text-[#101010]/70' : v === null || Math.abs(v) < 0.005 ? 'text-slate-500' : v > 0 ? 'text-up-ink' : 'text-down-ink';
  return <span className={cx('tabular-nums', tone, className)}>{formatAvg(v)}</span>;
}

function ChipContent({ id, avg, active, stacked = false }: { id: PresetId; avg: number | null; active: boolean; stacked?: boolean }) {
  if (stacked) {
    return (
      <span className="flex flex-col items-center gap-[3px] text-[11px] leading-none">
        <span className="inline-flex items-center gap-1">
          {id === 'hot' && <Icon.Flame width={11} height={11} />}
          {presetLabel(id)}
        </span>
        <Avg v={avg} active={active} className="text-[10.5px]" />
      </span>
    );
  }
  return (
    <>
      {id === 'hot' && <Icon.Flame width={12} height={12} />}
      {presetLabel(id)}
      <Avg v={avg} active={active} />
    </>
  );
}

/** square «♥» link to the donation page (a static page per language) */
const SUPPORT_CLASS =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-sm font-bold text-slate-400 transition-colors hover:border-white/20 hover:text-white sm:h-8 sm:w-8';

type RowLayout = 'inline' | 'stacked' | 'collapsed';

/**
 * All presets as chips while they fit in one row: «name +1.3%», or with the average under the name when
 * that is too wide; otherwise (phones) a single dropdown showing the active preset. Invisible copies of
 * both rows are measured, so the decision doesn't flip back and forth.
 */
function PresetRow(p: PresetRowProps) {
  const { lang, t } = useI18n();
  const rowRef = useRef<HTMLDivElement>(null);
  const inlineRef = useRef<HTMLDivElement>(null);
  const stackedRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [layout, setLayout] = useState<RowLayout>('inline');
  const collapsed = layout === 'collapsed';
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<CSSProperties | null>(null);
  const close = useCallback(() => setOpen(false), []);
  const hint = (id: PresetId) =>
    t('preset.hint', { p: presetLabel(id), n: p.groups[id].count, tf: TF_LABEL[p.tf], v: formatAvg(p.groups[id].avg) }) + `\n${t('avg.note')}`;

  useLayoutEffect(() => {
    const row = rowRef.current;
    const inline = inlineRef.current;
    const stacked = stackedRef.current;
    if (!row || !inline || !stacked) return;
    const check = () => {
      const fits = (el: HTMLElement) => el.scrollWidth <= row.clientWidth;
      setLayout(fits(inline) ? 'inline' : fits(stacked) ? 'stacked' : 'collapsed');
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(row);
    ro.observe(inline);
    ro.observe(stacked);
    return () => ro.disconnect();
  }, []);

  const stables = (
    <label className="ms-1 inline-flex h-9 min-w-0 cursor-pointer items-center gap-1.5 px-1 text-xs font-medium whitespace-nowrap text-slate-300 select-none hover:text-white sm:h-8">
      <input
        type="checkbox"
        checked={p.hideStables}
        onChange={(e) => p.onHideStables(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-up sm:h-3.5 sm:w-3.5"
      />
      <span className="truncate">{t('stables.hide')}</span>
    </label>
  );

  const support = (
    <a href={sitePath(lang, 'support')} aria-label={t('support.title')} title={t('support.title')} className={SUPPORT_CLASS}>
      {/* drawn, not typed: iOS turns the ♥ character into a red emoji */}
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path d="M12 21s-7.5-4.6-10-9.3C.3 8.300 1.700 4.500 5.300 3.800c2.300-.5 4.600.5 6.700 2.900 2.100-2.400 4.400-3.400 6.700-2.900 3.600.7 5 4.500 3.300 7.900C19.500 16.400 12 21 12 21z" />
      </svg>
    </a>
  );

  return (
    <div ref={rowRef} className="relative flex min-w-0 flex-1 items-center gap-1.5">
      {/* full-width copies used only for measuring */}
      {([inlineRef, stackedRef] as const).map((ref, i) => (
        <div key={i} ref={ref} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 flex items-center gap-1.5">
          {PRESET_IDS.map((id) => (
            <span key={id} className={chipClass(id, false)}>
              <ChipContent id={id} avg={p.groups[id].avg} active={false} stacked={i === 1} />
            </span>
          ))}
          <span className={SUPPORT_CLASS} />
          <span className="ms-1 inline-flex shrink-0 items-center gap-1.5 px-1 text-xs font-medium whitespace-nowrap">
            <span className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            {t('stables.hide')}
          </span>
        </div>
      ))}

      {collapsed ? (
        <>
          <button
            ref={btnRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            title={hint(p.preset)}
            onClick={() => {
              if (open) return setOpen(false);
              setAnchor(anchorFor(btnRef.current, 'left'));
              setOpen(true);
            }}
            className={cx(chipClass(p.preset, true), 'min-w-min !shrink-[1000] pe-2')}
          >
            {/* narrow phones: when both don't fit, the average wraps onto a hidden second line */}
            <span className="flex h-4 min-w-min flex-wrap items-center gap-x-1.5 overflow-hidden leading-4">
              <ChipContent id={p.preset} avg={p.groups[p.preset].avg} active />
            </span>
            <Icon.ChevronDown width={14} height={14} className={cx('shrink-0 transition-transform', open && 'rotate-180')} />
          </button>
          {support}
          <div className="flex-1" />
          {stables}
          {open && (
            <Popover anchor={anchor} title={t('preset.aria')} onClose={close} widthClass="w-60">
              {PRESET_IDS.map((id) => (
                <PopoverOption
                  key={id}
                  active={id === p.preset}
                  sheet={!anchor}
                  onSelect={() => {
                    p.onPreset(id);
                    setOpen(false);
                  }}
                >
                  <span className={cx('flex flex-1 items-center gap-2', id === 'hot' && 'text-hot')}>
                    {id === 'hot' && <Icon.Flame width={14} height={14} />}
                    {presetLabel(id)}
                  </span>
                  <Avg v={p.groups[id].avg} className="text-[12px]" />
                </PopoverOption>
              ))}
              <p className="px-3 pt-1.5 pb-1 text-[11px] leading-snug text-slate-500">{t('avg.note')}</p>
            </Popover>
          )}
        </>
      ) : (
        <>
          {PRESET_IDS.map((id) => {
            const active = p.preset === id;
            return (
              <button key={id} type="button" onClick={() => p.onPreset(id)} aria-pressed={active} title={hint(id)} className={chipClass(id, active)}>
                <ChipContent id={id} avg={p.groups[id].avg} active={active} stacked={layout === 'stacked'} />
              </button>
            );
          })}
          {support}
          {stables}
        </>
      )}
    </div>
  );
}

/**
 * Rank page picker: 1–100 / 101–200 / 201–300. It applies to «All» only: under a filter it steps back
 * (dimmed, showing the whole range the filter looks through) and picking a range returns to «All».
 */
function PageSelect({ page, onPage, preset, unbounded, avg }: { avg: Record<Page, number | null>; page: Page; onPage: (p: Page) => void; preset: PresetId; unbounded: boolean }) {
  const { t } = useI18n();
  const applies = preset === 'top100';
  const label = applies ? pageRange(page) : unbounded ? '—' : ALL_RANGE;
  const btnRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<CSSProperties | null>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('page.aria')}: ${label}`}
        title={t('page.aria')}
        onClick={() => {
          if (open) return setOpen(false);
          setAnchor(anchorFor(btnRef.current, 'left'));
          setOpen(true);
        }}
        className={cx(
          'inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border pe-2 ps-3 text-xs font-bold whitespace-nowrap tabular-nums transition-colors sm:h-8',
          open
            ? 'border-up text-white'
            : applies
              ? 'border-white/15 bg-white/[0.06] text-slate-100 hover:border-white/25'
              : 'border-white/[0.06] text-slate-500 hover:border-white/20 hover:text-slate-300',
        )}
      >
        {/* «1–100» stays «1–100» on right-to-left pages, not «100–1» */}
        <span dir="ltr">{label}</span>
        <Icon.ChevronDown width={14} height={14} className={cx('text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <Popover anchor={anchor} title={t('page.aria')} onClose={close} widthClass="w-48">
          {PAGES.map((pg) => (
            <PopoverOption
              key={pg}
              active={applies && pg === page}
              sheet={!anchor}
              onSelect={() => {
                onPage(pg);
                setOpen(false);
              }}
            >
              <span className="flex-1 tabular-nums">
                <span dir="ltr">{pageRange(pg)}</span>
              </span>
              <Avg v={avg[pg]} className="text-[12px]" />
            </PopoverOption>
          ))}
        </Popover>
      )}
    </>
  );
}
