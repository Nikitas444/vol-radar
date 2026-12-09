import { describe, expect, it } from 'vitest';
import { changeColor, NEUTRAL_RGB, turnoverColor } from '../../src/canvas/colors';
import { bubbleColor, contentText } from '../../src/canvas/drawBubble';
import { DICTS, LANGS } from '../../src/i18n';
import { makeCoin } from '../helpers';

describe('bubble colours', () => {
  it('green up, red down, grey when flat or unknown', () => {
    const up = changeColor(20, '24h');
    const down = changeColor(-20, '24h');
    expect(up[1]).toBeGreaterThan(up[0]);
    expect(down[0]).toBeGreaterThan(down[1]);
    expect(changeColor(null, '24h')).toEqual(changeColor(0, '24h'));
  });

  it('turnover goes from grey to amber and is capped', () => {
    expect(turnoverColor(0)[0]).toBeLessThan(turnoverColor(0.5)[0]);
    expect(turnoverColor(5)).toEqual(turnoverColor(0.5));
  });

  it('colour mode picks the right scale', () => {
    const c = makeCoin({ symbol: 'X', marketCap: 1e9, volume24h: 6e8 });
    expect(bubbleColor(c, 5, { tf: '24h', color: 'neutral' })).toEqual(NEUTRAL_RGB);
    expect(bubbleColor(c, 5, { tf: '24h', color: 'turnover' })).toEqual(turnoverColor(0.6));
    expect(bubbleColor(c, 5, { tf: '24h', color: 'change' })).toEqual(changeColor(5, '24h'));
  });
});

describe('bubble text', () => {
  const c = makeCoin({ symbol: 'X', name: 'Extremely Long Coin Name', rank: 7, price: 2.5, marketCap: 1e9, volume24h: 2.5e8 });
  it('renders every content mode, «—» when the period has no data', () => {
    expect(contentText(c, null, 'change')).toBe('—');
    expect(contentText(c, 3, 'change')).toMatch(/^\+3/);
    expect(contentText(c, null, 'rank')).toBe('#7');
    expect(contentText(c, null, 'turnover')).toMatch(/25/);
    expect(contentText(c, null, 'name').length).toBeLessThanOrEqual(14);
    for (const m of ['price', 'marketCap', 'volume'] as const) expect(contentText(c, null, m)).not.toBe('');
  });
});

describe('translations', () => {
  const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();

  it('every language has exactly the English keys, none empty', () => {
    const ref = Object.keys(DICTS.en).sort();
    for (const l of LANGS) {
      expect(Object.keys(DICTS[l]).sort(), l).toEqual(ref);
      for (const [k, v] of Object.entries(DICTS[l])) expect(v.trim(), `${l}:${k}`).not.toBe('');
    }
  });

  it('placeholders match English in every language', () => {
    for (const l of LANGS) {
      for (const [k, v] of Object.entries(DICTS.en)) {
        expect(placeholders(DICTS[l][k as keyof typeof DICTS.en]), `${l}:${k}`).toBe(placeholders(v));
      }
    }
  });
});

describe('right-to-left', () => {
  it('Arabic turns the page right-to-left and back; html lang carries the Chinese script', async () => {
    const { setLang } = await import('../../src/i18n');
    setLang('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    setLang('zh');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('zh-Hans');
    setLang('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('every language names itself in the picker', async () => {
    const { LANG_NAME } = await import('../../src/i18n');
    expect(LANG_NAME).toMatchObject({ hi: 'हिन्दी', tr: 'Türkçe', zh: '简体中文', id: 'Bahasa Indonesia', ja: '日本語', ko: '한국어', ar: 'العربية' });
  });
});
