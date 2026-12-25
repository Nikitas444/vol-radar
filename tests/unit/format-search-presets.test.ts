import { afterEach, describe, expect, it } from 'vitest';
import { changeClass, formatAvg, formatCompact, formatPct, formatPrice, formatRatio } from '../../src/lib/format';
import { isHot, searchCoins, volRatio } from '../../src/lib/metrics';
import { applyPreset, averageChange } from '../../src/lib/presets';
import { setLang } from '../../src/i18n';
import { makeCoin } from '../helpers';

afterEach(() => setLang('en'));

describe('format', () => {
  it('percent: sign, real minus, «—» for missing values', () => {
    setLang('en');
    expect(formatPct(5.25)).toBe('+5.3%');
    expect(formatPct(-3)).toBe('−3.0%');
    expect(formatPct(0)).toBe('0.0%');
    expect(formatPct(1234)).toBe('+1234%');
    for (const v of [null, undefined, NaN, Infinity]) expect(formatPct(v)).toBe('—');
  });

  it('follows the interface language', () => {
    setLang('ru');
    expect(formatPct(1.5)).toBe('+1,5%');
    expect(formatPrice(1234.4)).toMatch(/^1\s234/);
    setLang('de');
    expect(formatPct(-1.5)).toBe('−1,5%');
  });

  it('new languages: their own number style, Western digits in Arabic', () => {
    setLang('tr');
    expect(formatPct(1.5)).toBe('+1,5%');
    setLang('ja');
    expect(formatCompact(5.6e9)).toBe('$56億');
    setLang('hi');
    expect(formatPrice(68123.45)).toBe('$68,123');
    expect(formatCompact(7.8e6)).toMatch(/^\$78\s?लाख$/);
    setLang('ar');
    expect(formatPrice(1.5)).toMatch(/1\.50/);
    expect(formatPrice(68123.45)).not.toContain('US$');
    expect(formatPrice(68123.45)).toMatch(/68,123/);
  });

  it('Arabic: every number is wrapped in an isolate, so right-to-left text cannot reorder sign and digits', () => {
    setLang('ar');
    const FSI = '\u2068';
    const PDI = '\u2069';
    for (const s of [formatPct(4.25), formatPct(-3), formatPrice(1.5), formatCompact(2e9), formatRatio(0.3)]) {
      expect(s.startsWith(FSI) && s.endsWith(PDI), s).toBe(true);
    }
    expect(formatPct(4.25)).toBe(`${FSI}+4.3%${PDI}`);
    expect(formatPct(null)).toBe('—');
    setLang('en');
    expect(formatPct(4.25)).toBe('+4.3%');
  });

  it('prices keep meaningful digits for tiny coins', () => {
    setLang('en');
    expect(formatPrice(0.000003678)).toMatch(/0\.00000367|0\.00000368/);
    expect(formatPrice(65000)).toContain('65,000');
    expect(formatCompact(1.5e9)).toMatch(/1\.5\s?B/);
    expect(formatRatio(0.061)).toMatch(/6\.1%/);
  });

  it('change colour classes', () => {
    expect(changeClass(2)).not.toBe(changeClass(-2));
    expect(changeClass(null)).toBe(changeClass(0));
  });
});

describe('search', () => {
  const coins = [
    makeCoin({ symbol: 'APT', name: 'Aptos', rank: 115 }),
    makeCoin({ symbol: 'APE', name: 'ApeCoin', rank: 180 }),
    makeCoin({ symbol: 'ETH', name: 'Ethereum', rank: 2 }),
    makeCoin({ symbol: 'ETHFI', name: 'ether.fi', rank: 90 }),
    makeCoin({ symbol: 'WETH', name: 'Wrapped Ether', rank: 30 }),
  ];

  it('exact ticker first, then prefix, then name, then substring', () => {
    expect(searchCoins(coins, 'eth').map((c) => c.symbol)).toEqual(['ETH', 'ETHFI', 'WETH']);
    expect(searchCoins(coins, 'aptos')[0].symbol).toBe('APT');
    expect(searchCoins(coins, '  APT ')[0].symbol).toBe('APT');
  });

  it('empty query and limit', () => {
    expect(searchCoins(coins, '   ')).toEqual([]);
    expect(searchCoins(coins, 'e', 2)).toHaveLength(2);
  });
});

describe('metrics and presets', () => {
  it('turnover ratio and hot flag tolerate zero market cap', () => {
    expect(volRatio(makeCoin({ symbol: 'Z', marketCap: 0 }))).toBe(0);
    expect(isHot(makeCoin({ symbol: 'H', marketCap: 1e9, volume24h: 5e8 }))).toBe(true);
    expect(isHot(makeCoin({ symbol: 'J', change: { '1h': -6 }, volume24h: 1 }))).toBe(true);
    expect(isHot(makeCoin({ symbol: 'Q', volume24h: 1e7 }))).toBe(false);
  });

  const coins = [
    makeCoin({ symbol: 'UP', rank: 3, change: { '15m': 2, '24h': -1 } }),
    makeCoin({ symbol: 'DOWN', rank: 2, change: { '15m': -3, '24h': 4 } }),
    makeCoin({ symbol: 'NODATA', rank: 4, change: { '15m': null } }),
    makeCoin({ symbol: 'USDT', rank: 1, isStable: true, change: { '15m': 0.01 } }),
  ];
  const ctx = (tf: '15m' | '24h', hideStables = true) => ({ tf, hideStables, watchlist: new Set(['USDT', 'UP']) });

  it('gainers / losers use the tab period and skip coins without data', () => {
    expect(applyPreset(coins, 'gainers', ctx('15m')).map((c) => c.symbol)).toEqual(['UP']);
    expect(applyPreset(coins, 'losers', ctx('15m')).map((c) => c.symbol)).toEqual(['DOWN']);
    expect(applyPreset(coins, 'gainers', ctx('24h')).map((c) => c.symbol)).toEqual(['DOWN']);
  });

  it('stables are hidden on request, but starred stables stay in the watchlist', () => {
    expect(applyPreset(coins, 'top100', ctx('24h')).map((c) => c.symbol)).toEqual(['DOWN', 'UP', 'NODATA']);
    expect(applyPreset(coins, 'top100', ctx('24h', false))[0].symbol).toBe('USDT');
    expect(applyPreset(coins, 'watchlist', ctx('24h')).map((c) => c.symbol).sort()).toEqual(['UP', 'USDT']);
  });

  it('group average: plain mean over the period, coins without data left out', () => {
    expect(averageChange(coins, '24h')).toBeCloseTo((-1 + 4 + 0 + 0) / 4);
    expect(averageChange(coins.slice(0, 3), '15m')).toBeCloseTo(-0.5);
    expect(averageChange([coins[2]], '15m')).toBeNull();
    expect(averageChange([], '24h')).toBeNull();
  });

  it('group average keeps two digits below one percent', () => {
    setLang('ru');
    expect(formatAvg(0.453)).toBe('+0,45%');
    expect(formatAvg(-1.26)).toBe('−1,3%');
    expect(formatAvg(null)).toBe('—');
  });
});
