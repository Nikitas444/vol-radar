import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Sentiment } from '../types/market';
import { SHORT_TFS, TF_LABEL, TIMEFRAMES } from '../lib/constants';
import { autoName, COLORS, CONTENTS, DEFAULT_TABS, MAX_TABS, newTabId, SIZES, tabName, type TabConfig } from '../lib/tabs';
import { formatPct } from '../lib/format';
import { useI18n } from '../i18n';
import { anchorFor, Popover } from './Popover';
import { cx, Icon } from './ui';

interface Props {
  tabs: TabConfig[];
  active: string;
  onActive: (id: string) => void;
  onTabs: (tabs: TabConfig[], active?: string) => void;
  sentiment: Sentiment | null;
}

/**
 * Configurable view tabs (period · size · text · colour). Each tab is tinted by the market's
 * cap-weighted move over its own period. Drag to reorder (desktop), ✎ edits, + adds.
 */
export function TabBar({ tabs, active, onActive, onTabs, sentiment }: Props) {
  const { t } = useI18n();
  const barRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<CSSProperties | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const close = useCallback(() => setEditing(null), []);

  const openEditor = (id: string) => {
    setAnchor(anchorFor(barRef.current, 'left'));
    setEditing(id);
  };
  const addTab = () => {
    const base = tabs.find((x) => x.id === active) ?? tabs[0];
    const tab: TabConfig = { ...base, id: newTabId(), name: '' };
    onTabs([...tabs, tab], tab.id);
    openEditor(tab.id);
  };

  const editTab = tabs.find((x) => x.id === editing) ?? null;

  return (
    <>
      <div ref={barRef} className="flex min-w-0 items-center gap-1 max-sm:flex-1">
        <div role="tablist" aria-label={t('tab.aria')} className="glass-inset flex min-w-0 overflow-x-auto rounded-xl p-0.5 no-scrollbar max-sm:flex-1">
          {tabs.map((tab, i) => {
            const on = tab.id === active;
            const wc = sentiment?.weightedChange[tab.period];
            const tone = wc === undefined ? 'neutral' : wc >= 0 ? 'up' : 'down';
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={on}
                draggable
                onDragStart={() => setDragId(tab.id)}
                onDragEnd={() => setDragId(null)}
                onDragOver={(e) => {
                  if (!dragId || dragId === tab.id) return;
                  e.preventDefault();
                  const from = tabs.findIndex((x) => x.id === dragId);
                  const next = [...tabs];
                  next.splice(i, 0, next.splice(from, 1)[0]);
                  onTabs(next);
                }}
                onClick={() => onActive(tab.id)}
                title={[
                  tabName(tab),
                  wc === undefined ? '' : t('tf.hint', { tf: TF_LABEL[tab.period], v: formatPct(wc, 2) }),
                  i < 9 ? `[${i + 1}]` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
                className={cx(
                  'h-9 shrink-0 rounded-[9px] px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:h-8 max-sm:min-w-0 max-sm:flex-auto max-sm:px-2',
                  dragId === tab.id && 'opacity-50',
                  on
                    ? tone === 'down'
                      ? 'bg-down text-[#101010]'
                      : 'bg-up text-[#101010]'
                    : tone === 'up'
                      ? 'text-up-ink hover:bg-white/5'
                      : tone === 'down'
                        ? 'text-down-ink hover:bg-white/5'
                        : 'text-slate-300 hover:bg-white/5',
                )}
              >
                {tabName(tab)}
              </button>
            );
          })}
        </div>
        <SmallButton label={t('tab.edit')} onClick={() => openEditor(active)} active={!!editing}>
          <Icon.Pencil width={14} height={14} />
        </SmallButton>
        <SmallButton label={t('tab.add')} onClick={addTab} disabled={tabs.length >= MAX_TABS}>
          <Icon.Plus width={15} height={15} />
        </SmallButton>
      </div>

      {editTab && (
        <Popover anchor={anchor} title={t('tab.edit')} onClose={close} widthClass="w-[min(600px,calc(100vw-16px))]" keepOnResize>
          <TabEditor
            tab={editTab}
            index={tabs.indexOf(editTab)}
            count={tabs.length}
            onChange={(next) => onTabs(tabs.map((x) => (x.id === next.id ? next : x)))}
            onMove={(dir) => {
              const i = tabs.indexOf(editTab);
              const j = i + dir;
              if (j < 0 || j >= tabs.length) return;
              const next = [...tabs];
              [next[i], next[j]] = [next[j], next[i]];
              onTabs(next);
            }}
            onDelete={() => {
              const rest = tabs.filter((x) => x.id !== editTab.id);
              onTabs(rest, editTab.id === active ? rest[Math.max(0, tabs.indexOf(editTab) - 1)].id : undefined);
              close();
            }}
            onReset={() => {
              onTabs(DEFAULT_TABS, DEFAULT_TABS[1].id);
              close();
            }}
            onDone={close}
          />
        </Popover>
      )}
    </>
  );
}

function SmallButton({ label, onClick, active, disabled, children }: { label: string; onClick: () => void; active?: boolean; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-30 sm:h-8',
        active ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white',
      )}
    >
      {children}
    </button>
  );
}

interface EditorProps {
  tab: TabConfig;
  index: number;
  count: number;
  onChange: (t: TabConfig) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
  onReset: () => void;
  onDone: () => void;
}

function TabEditor({ tab, index, count, onChange, onMove, onDelete, onReset, onDone }: EditorProps) {
  const { t } = useI18n();
  const set = (p: Partial<TabConfig>) => onChange({ ...tab, ...p });
  return (
    <div className="flex flex-col gap-3 p-1.5 sm:p-2.5">
      <label className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 focus-within:border-white/25">
        <Icon.Pencil width={14} height={14} className="text-slate-500" />
        <input
          value={tab.name}
          maxLength={24}
          onChange={(e) => set({ name: e.target.value })}
          placeholder={t('tab.namePh', { n: autoName(tab) })}
          aria-label={t('tab.name')}
          className="w-full min-w-0 bg-transparent text-base text-white placeholder:text-slate-500 focus:outline-none sm:text-[13px]"
        />
      </label>

      <Group title={t('tab.period')}>
        {TIMEFRAMES.map((p) => (
          <Chip key={p} on={tab.period === p} onClick={() => set({ period: p })} dot={SHORT_TFS.includes(p)}>
            {TF_LABEL[p]}
          </Chip>
        ))}
      </Group>
      {SHORT_TFS.includes(tab.period) && <p className="-mt-1.5 text-[11px] leading-snug text-slate-500">{t('tab.shortHint')}</p>}

      <Group title={t('tab.size')}>
        {SIZES.map((s) => (
          <Chip key={s} on={tab.size === s} onClick={() => set({ size: s })}>
            {t(`metric.${s}`)}
          </Chip>
        ))}
      </Group>
      <Group title={t('tab.content')}>
        {CONTENTS.map((c) => (
          <Chip key={c} on={tab.content === c} onClick={() => set({ content: c })}>
            {t(`content.${c}`)}
          </Chip>
        ))}
      </Group>
      <Group title={t('tab.color')}>
        {COLORS.map((c) => (
          <Chip key={c} on={tab.color === c} onClick={() => set({ color: c })}>
            {t(`color.${c}`)}
          </Chip>
        ))}
      </Group>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-3">
        <FootButton label={t('tab.moveLeft')} onClick={() => onMove(-1)} disabled={index <= 0}>
          <Icon.ArrowLeft width={15} height={15} className="rtl:-scale-x-100" />
        </FootButton>
        <FootButton label={t('tab.moveRight')} onClick={() => onMove(1)} disabled={index >= count - 1}>
          <Icon.ArrowRight width={15} height={15} className="rtl:-scale-x-100" />
        </FootButton>
        <FootButton label={t('tab.delete')} onClick={onDelete} disabled={count <= 1} danger>
          <Icon.Trash width={15} height={15} />
        </FootButton>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-semibold text-slate-400 hover:bg-white/[0.06] hover:text-white"
        >
          <Icon.Reset width={14} height={14} /> {t('tab.reset')}
        </button>
        <span className="hidden flex-1 text-end text-[11px] text-slate-600 sm:block">{t('tab.keys')}</span>
        <button
          type="button"
          onClick={onDone}
          className="ms-auto inline-flex h-9 items-center rounded-lg bg-up px-4 text-[13px] font-bold text-[#101010] sm:ms-0"
        >
          {t('tab.done')}
        </button>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{title}</div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ on, onClick, children, dot }: { on: boolean; onClick: () => void; children: ReactNode; dot?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        'relative inline-flex h-9 items-center rounded-lg px-3 text-[12px] font-semibold whitespace-nowrap transition-colors sm:h-8',
        on ? 'bg-up text-[#101010]' : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1] hover:text-white',
      )}
    >
      {children}
      {dot && <span className={cx('absolute end-1 top-1 h-1 w-1 rounded-full', on ? 'bg-[#101010]/60' : 'bg-amber-300/80')} />}
    </button>
  );
}

function FootButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 transition-colors disabled:opacity-30',
        danger ? 'text-down hover:bg-down/10' : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
      )}
    >
      {children}
    </button>
  );
}
