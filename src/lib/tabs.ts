import type { ColorMode, ContentMetric, SizeMetric, Timeframe } from '../types/market';
import { TF_LABEL, TIMEFRAMES } from './constants';
import { t } from '../i18n';

/** A configurable view tab: period + what bubble size, text and colour mean. */
export interface TabConfig {
  id: string;
  /** custom name; empty → auto name */
  name: string;
  period: Timeframe;
  size: SizeMetric;
  content: ContentMetric;
  color: ColorMode;
}

export const SIZES: SizeMetric[] = ['marketCap', 'volume', 'change', 'turnover', 'rank'];
export const CONTENTS: ContentMetric[] = ['change', 'price', 'marketCap', 'volume', 'turnover', 'rank', 'name'];
export const COLORS: ColorMode[] = ['change', 'turnover', 'neutral'];
export const MAX_TABS = 9;

const tab = (period: Timeframe, size: SizeMetric = 'marketCap'): TabConfig => ({
  id: `d-${period}`,
  name: '',
  period,
  size,
  content: 'change',
  color: 'change',
});

export const DEFAULT_TABS: TabConfig[] = [tab('1h'), tab('24h'), tab('7d'), tab('30d')];

export const newTabId = () => `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** "24H", "15M · Volume", "7D · Vol/MCap" … — only what differs from the defaults is spelled out */
export function autoName(c: TabConfig): string {
  const parts = [TF_LABEL[c.period]];
  if (c.size !== 'marketCap') parts.push(t(`metric.short.${c.size}`));
  else if (c.color === 'turnover') parts.push(t('color.short.turnover'));
  return parts.join(' · ');
}

export const tabName = (c: TabConfig) => c.name.trim() || autoName(c);

const pick = <T>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);

export function sanitizeTabs(raw: unknown, legacySize?: unknown): TabConfig[] {
  if (!Array.isArray(raw)) {
    // first run after the upgrade: keep the user's old size metric on the default tabs
    const size = pick(legacySize, SIZES, 'marketCap');
    return DEFAULT_TABS.map((d) => ({ ...d, size }));
  }
  const seen = new Set<string>();
  const out: TabConfig[] = [];
  for (const r of raw.slice(0, MAX_TABS)) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Partial<Record<keyof TabConfig, unknown>>;
    let id = typeof o.id === 'string' && o.id ? o.id.slice(0, 40) : newTabId();
    if (seen.has(id)) id = newTabId();
    seen.add(id);
    out.push({
      id,
      name: typeof o.name === 'string' ? o.name.slice(0, 24) : '',
      period: pick(o.period, TIMEFRAMES, '24h'),
      size: pick(o.size, SIZES, 'marketCap'),
      content: pick(o.content, CONTENTS, 'change'),
      color: pick(o.color, COLORS, 'change'),
    });
  }
  return out.length ? out : DEFAULT_TABS;
}
