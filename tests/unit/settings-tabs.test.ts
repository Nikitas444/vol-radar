import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, sanitizeSettings } from '../../src/lib/settings';
import { autoName, DEFAULT_TABS, MAX_TABS, sanitizeTabs, tabName } from '../../src/lib/tabs';
import { setLang } from '../../src/i18n';

describe('sanitizeSettings', () => {
  it('returns defaults for garbage', () => {
    for (const raw of [null, undefined, 42, 'x', []]) expect(sanitizeSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });

  it('migrates pre-tabs settings: old timeframe → active tab, old size metric → all default tabs', () => {
    const s = sanitizeSettings({ view: 'table', tf: '7d', metric: 'volume', preset: 'gainers', hideStables: false, page: 2 });
    expect(s.view).toBe('table');
    expect(s.activeTab).toBe('d-7d');
    expect(s.tabs.map((t) => t.size)).toEqual(['volume', 'volume', 'volume', 'volume']);
    expect(s).toMatchObject({ preset: 'gainers', hideStables: false, page: 2 });
  });

  it('repairs unknown values field by field', () => {
    const s = sanitizeSettings({ view: 'globe', preset: 'nope', hideStables: 'yes', page: 7, activeTab: 'missing' });
    expect(s.view).toBe('physics');
    expect(s.preset).toBe('top100');
    expect(s.hideStables).toBe(true);
    expect(s.page).toBe(1);
    expect(s.activeTab).toBe('d-24h');
  });

  it('keeps a valid custom tab selection', () => {
    const tabs = [{ id: 'mine', name: 'Scalp', period: '15m', size: 'turnover', content: 'price', color: 'turnover' }];
    const s = sanitizeSettings({ tabs, activeTab: 'mine' });
    expect(s.activeTab).toBe('mine');
    expect(s.tabs[0]).toEqual(tabs[0]);
  });
});

describe('sanitizeTabs', () => {
  it('fixes each field, dedupes ids and caps the count', () => {
    const raw = [
      { id: 'a', name: 'x'.repeat(50), period: '2h', size: 'weird', content: 1, color: 'pink' },
      { id: 'a', period: '1y' },
      null,
      ...Array.from({ length: 20 }, (_, i) => ({ id: `t${i}`, period: '1h' })),
    ];
    const tabs = sanitizeTabs(raw);
    expect(tabs.length).toBeLessThanOrEqual(MAX_TABS);
    expect(tabs[0]).toMatchObject({ id: 'a', period: '24h', size: 'marketCap', content: 'change', color: 'change' });
    expect(tabs[0].name).toHaveLength(24);
    expect(new Set(tabs.map((t) => t.id)).size).toBe(tabs.length);
    expect(tabs[1].period).toBe('1y');
  });

  it('never returns an empty tab bar', () => {
    expect(sanitizeTabs([])).toEqual(DEFAULT_TABS);
    expect(sanitizeTabs([null, 1, 'x'])).toEqual(DEFAULT_TABS);
  });

  it('auto-names tabs by what differs from the defaults; custom names win', () => {
    setLang('en');
    const base = DEFAULT_TABS[1];
    expect(autoName(base)).toBe('24H');
    expect(autoName({ ...base, period: '15m', size: 'volume' })).toBe('15M · Volume');
    expect(autoName({ ...base, color: 'turnover' })).toBe('24H · Turnover');
    expect(tabName({ ...base, name: '  My scalp ' })).toBe('My scalp');
    expect(tabName({ ...base, name: '   ' })).toBe('24H');
  });
});
