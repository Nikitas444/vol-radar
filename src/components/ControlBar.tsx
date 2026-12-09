import type { Sentiment, SizeMetric, Timeframe, ViewMode } from '../types/market';
import { METRIC_LABEL, TF_LABEL, TIMEFRAMES } from '../lib/constants';
import { PRESETS, type PresetId } from '../lib/presets';
import { cx, Icon, IconButton, Segmented } from './ui';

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
}

const METRICS: SizeMetric[] = ['marketCap', 'volume', 'change'];
const METRIC_SHORT: Record<SizeMetric, string> = { marketCap: 'MCap', volume: 'Volume', change: '% Chg' };

export function ControlBar(p: Props) {
  const canvasView = p.view !== 'table';
  return (
    <div className="glass pointer-events-auto flex flex-col gap-2 rounded-2xl p-2 lg:flex-row lg:items-center">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <Segmented
          ariaLabel="Timeframe"
          size="sm"
          value={p.tf}
          onChange={p.onTf}
          options={TIMEFRAMES.map((t) => {
            const wc = p.sentiment?.weightedChange[t];
            return {
              value: t,
              label: TF_LABEL[t],
              tone: wc === undefined ? 'neutral' : wc >= 0 ? 'up' : 'down',
              title: wc === undefined ? undefined : `Market ${TF_LABEL[t]}: ${wc >= 0 ? '+' : ''}${wc.toFixed(2)}% (MCap-weighted)`,
            };
          })}
        />
        <Segmented
          ariaLabel="Bubble size metric"
          size="sm"
          value={p.metric}
          onChange={p.onMetric}
          options={METRICS.map((m) => ({ value: m, label: METRIC_SHORT[m], title: `Size by ${METRIC_LABEL[m]}` }))}
          className={cx(!canvasView && 'pointer-events-none opacity-40')}
        />
        {canvasView && (
          <span className="hidden sm:contents">
          <IconButton
            label={p.frozen ? 'Resume' : 'Freeze'}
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

      <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto no-scrollbar">
        {PRESETS.map((pr) => {
          const active = p.preset === pr.id;
          return (
            <button
              key={pr.id}
              type="button"
              onClick={() => p.onPreset(pr.id)}
              aria-pressed={active}
              className={cx(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:h-8',
                active
                  ? 'border-up bg-up text-[#101010]'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200',
                pr.id === 'hot' && !active && 'text-hot',
              )}
            >
              {pr.id === 'hot' && <Icon.Flame width={12} height={12} />}
              {pr.label}
              <span className={cx('tabular-nums', active ? 'text-[#101010]/60' : 'text-slate-600')}>{p.counts[pr.id]}</span>
            </button>
          );
        })}
        <label className="ml-1 inline-flex h-9 shrink-0 sm:h-8 cursor-pointer items-center gap-1.5 px-1 text-xs font-medium text-slate-500 select-none hover:text-slate-300">
          <input
            type="checkbox"
            checked={p.hideStables}
            onChange={(e) => p.onHideStables(e.target.checked)}
            className="h-4 w-4 accent-[#4dab73] sm:h-3.5 sm:w-3.5"
          />
          No stables
        </label>
      </div>
    </div>
  );
}
