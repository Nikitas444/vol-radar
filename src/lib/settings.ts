import type { ViewMode } from '../types/market';
import { PAGES, type Page } from './constants';
import { DEFAULT_TABS, sanitizeTabs, type TabConfig } from './tabs';
import { PRESET_IDS, type PresetId } from './presets';

export interface Settings {
  view: ViewMode;
  /** configurable view tabs (period · size · text · colour) */
  tabs: TabConfig[];
  activeTab: string;
  preset: PresetId;
  hideStables: boolean;
  page: Page;
}

export const DEFAULT_SETTINGS: Settings = {
  view: 'physics',
  tabs: DEFAULT_TABS,
  activeTab: 'd-24h',
  preset: 'top100',
  hideStables: true,
  page: 1,
};

/** repairs stored settings and migrates the pre-tabs `tf` / `metric` fields */
export function sanitizeSettings(raw: unknown): Settings {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings | 'tf' | 'metric', unknown>>;
  // `tf` / `metric` are the pre-tabs settings: migrated onto the default tabs
  const tabs = sanitizeTabs(o.tabs, o.metric);
  const legacy = typeof o.tf === 'string' ? `d-${o.tf}` : null;
  const activeTab = [o.activeTab, legacy].find((id) => tabs.some((t) => t.id === id)) as string | undefined;
  const pick = <T,>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);
  return {
    view: pick(o.view, ['physics', 'quadrant', 'table'] as const, DEFAULT_SETTINGS.view),
    tabs,
    activeTab: activeTab ?? (tabs.find((t) => t.period === '24h') ?? tabs[0]).id,
    preset: pick(o.preset, PRESET_IDS, DEFAULT_SETTINGS.preset),
    hideStables: typeof o.hideStables === 'boolean' ? o.hideStables : DEFAULT_SETTINGS.hideStables,
    page: pick(o.page, PAGES, DEFAULT_SETTINGS.page),
  };
}
