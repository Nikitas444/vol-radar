import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Sentiment, SizeMetric, Timeframe, ViewMode } from '../types/market';
import { PAGES, pageRange, TF_LABEL, TIMEFRAMES, type Page } from '../lib/constants';
import { PRESET_IDS, presetLabel, type PresetId } from '../lib/presets';
import { formatPct } from '../lib/format';
import { useI18n } from '../i18n';
import { cx, Icon, IconButton, Segmented } from './ui';
import { anchorFor, Popover, PopoverOption } from './Popover';

interface Props {
  view: ViewMode;
  tf: Timeframe;
  onTf: (tf: Timeframe) => void;
  metric: SizeMetric;
  onMetric: (m: SizeMetric) => void;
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
}

const METRICS: SizeMetric[] = ['marketCap', 'volume', 'change'];
export function ControlBar(p: Props) {
  const { t } = useI18n();
  const canvasView = p.view !== 'table';
  return (
    <div className="bar pointer-events-auto flex flex-col gap-2 px-2 py-2 md:px-3 lg:flex-row lg:items-center">
      {/* left group never shrinks on desktop (long Freeze labels in de/fr); presets scroll instead */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar lg:shrink-0">
        <Segmented
          ariaLabel={t('tf.aria')}
          size="sm"
          fill
          value={p.tf}
          onChange={p.onTf}
          options={TIMEFRAMES.map((tf) => {
            const wc = p.sentiment?.weightedChange[tf];
            return {
              value: tf,
              label: TF_LABEL[tf],
              tone: wc === undefined ? 'neutral' : wc >= 0 ? 'up' : 'down',
              title: wc === undefined ? undefined : t('tf.hint', { tf: TF_LABEL[tf], v: formatPct(wc, 2) }),
            };
          })}
        />
        <Segmented
          ariaLabel={t('metric.aria')}
          size="sm"
          fill
          value={p.metric}
          onChange={p.onMetric}
          options={METRICS.map((m) => ({ value: m, label: t(`metric.short.${m}`), title: t('metric.hint', { m: t(`metric.${m}`) }) }))}
          className={cx(!canvasView && 'pointer-events-none opacity-40')}
        />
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
      <PageSelect page={p.page} onPage={p.onPage} />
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
    'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:h-8',
    active
      ? 'border-up bg-up text-[#101010]'
      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200',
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
function PresetRow(p: PresetRowProps) {
  const { t } = useI18n();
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
    <label className="ml-1 inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 px-1 text-xs font-medium whitespace-nowrap text-slate-500 select-none hover:text-slate-300 sm:h-8">
      <input
        type="checkbox"
        checked={p.hideStables}
        onChange={(e) => p.onHideStables(e.target.checked)}
        className="h-4 w-4 accent-[#4dab73] sm:h-3.5 sm:w-3.5"
      />
      {t('stables.hide')}
    </label>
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
        <span className="ml-1 inline-flex shrink-0 items-center gap-1.5 px-1 text-xs font-medium whitespace-nowrap">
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
            className={cx(chipClass(p.preset, true), 'min-w-0 pr-2')}
          >
            <ChipContent id={p.preset} count={p.counts[p.preset]} active />
            <Icon.ChevronDown width={14} height={14} className={cx('transition-transform', open && 'rotate-180')} />
          </button>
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
                  <span className="text-[12px] text-slate-500 tabular-nums">{p.counts[id]}</span>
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
          {stables}
        </>
      )}
    </div>
  );
}

/** Rank page picker: 1–100 / 101–200 / 201–300 */
function PageSelect({ page, onPage }: { page: Page; onPage: (p: Page) => void }) {
  const { t } = useI18n();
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
        aria-label={`${t('page.aria')}: ${pageRange(page)}`}
        title={t('page.aria')}
        onClick={() => {
          if (open) return setOpen(false);
          setAnchor(anchorFor(btnRef.current, 'left'));
          setOpen(true);
        }}
        className={cx(
          'inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border pr-2 pl-3 text-xs font-bold whitespace-nowrap tabular-nums transition-colors sm:h-8',
          open ? 'border-up text-white' : 'border-white/15 bg-white/[0.06] text-slate-100 hover:border-white/25',
        )}
      >
        {pageRange(page)}
        <Icon.ChevronDown width={14} height={14} className={cx('text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <Popover anchor={anchor} title={t('page.aria')} onClose={close} widthClass="w-40">
          {PAGES.map((pg) => (
            <PopoverOption
              key={pg}
              active={pg === page}
              sheet={!anchor}
              onSelect={() => {
                onPage(pg);
                setOpen(false);
              }}
            >
              <span className="flex-1 tabular-nums">{pageRange(pg)}</span>
            </PopoverOption>
          ))}
        </Popover>
      )}
    </>
  );
}
