import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Sentiment, ViewMode } from '../types/market';
import type { TabConfig } from '../lib/tabs';
import { TabBar } from './TabBar';
import { ALL_RANGE, PAGES, pageRange, type Page } from '../lib/constants';
import { PRESET_IDS, presetLabel, type PresetId } from '../lib/presets';
import { sitePath, useI18n } from '../i18n';
import { cx, Icon, IconButton } from './ui';
import { anchorFor, Popover, PopoverOption } from './Popover';

interface Props {
  view: ViewMode;
  tabs: TabConfig[];
  activeTab: string;
  onActiveTab: (id: string) => void;
  onTabs: (tabs: TabConfig[], active?: string) => void;
  preset: PresetId;
  onPreset: (p: PresetId) => void;
  counts: Record<PresetId, number>;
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
      <PageSelect page={p.page} onPage={p.onPage} preset={p.preset} unbounded={p.unbounded} />
      <PresetRow
        preset={p.preset}
        onPreset={p.onPreset}
        counts={p.counts}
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
  counts: Record<PresetId, number>;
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

function ChipContent({ id, count, active }: { id: PresetId; count: number; active: boolean }) {
  return (
    <>
      {id === 'hot' && <Icon.Flame width={12} height={12} />}
      {presetLabel(id)}
      <span className={cx('tabular-nums', active ? 'text-[#101010]/60' : 'text-slate-600')}>{count}</span>
    </>
  );
}

/**
 * All presets as chips while they fit in one row; otherwise (phones, long translations)
 * a single dropdown showing the active preset. An invisible copy of the full row is
 * measured, so the decision doesn't flip back and forth.
 */
/** square «♥» link to the donation page (a static page per language) */
const SUPPORT_CLASS =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-sm font-bold text-slate-400 transition-colors hover:border-white/20 hover:text-white sm:h-8 sm:w-8';

function PresetRow(p: PresetRowProps) {
  const { lang, t } = useI18n();
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<CSSProperties | null>(null);
  const close = useCallback(() => setOpen(false), []);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;
    const check = () => setCollapsed(measure.scrollWidth > row.clientWidth);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(row);
    ro.observe(measure);
    return () => ro.disconnect();
  }, []);

  const stables = (
    <label className="ms-1 inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 px-1 text-xs font-medium whitespace-nowrap text-slate-300 select-none hover:text-white sm:h-8">
      <input
        type="checkbox"
        checked={p.hideStables}
        onChange={(e) => p.onHideStables(e.target.checked)}
        className="h-4 w-4 accent-[#4dab73] sm:h-3.5 sm:w-3.5"
      />
      {t('stables.hide')}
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
      {/* full-width copy used only for measuring */}
      <div ref={measureRef} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 flex items-center gap-1.5">
        {PRESET_IDS.map((id) => (
          <span key={id} className={chipClass(id, false)}>
            <ChipContent id={id} count={p.counts[id]} active={false} />
          </span>
        ))}
        <span className={SUPPORT_CLASS} />
        <span className="ms-1 inline-flex shrink-0 items-center gap-1.5 px-1 text-xs font-medium whitespace-nowrap">
          <span className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          {t('stables.hide')}
        </span>
      </div>

      {collapsed ? (
        <>
          <button
            ref={btnRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => {
              if (open) return setOpen(false);
              setAnchor(anchorFor(btnRef.current, 'left'));
              setOpen(true);
            }}
            className={cx(chipClass(p.preset, true), 'min-w-0 pe-2')}
          >
            <ChipContent id={p.preset} count={p.counts[p.preset]} active />
            <Icon.ChevronDown width={14} height={14} className={cx('transition-transform', open && 'rotate-180')} />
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
                  <span className="text-[12px] text-slate-400 tabular-nums">{p.counts[id]}</span>
                </PopoverOption>
              ))}
            </Popover>
          )}
        </>
      ) : (
        <>
          {PRESET_IDS.map((id) => {
            const active = p.preset === id;
            return (
              <button key={id} type="button" onClick={() => p.onPreset(id)} aria-pressed={active} className={chipClass(id, active)}>
                <ChipContent id={id} count={p.counts[id]} active={active} />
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
function PageSelect({ page, onPage, preset, unbounded }: { page: Page; onPage: (p: Page) => void; preset: PresetId; unbounded: boolean }) {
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
        <Popover anchor={anchor} title={t('page.aria')} onClose={close} widthClass="w-40">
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
            </PopoverOption>
          ))}
        </Popover>
      )}
    </>
  );
}
