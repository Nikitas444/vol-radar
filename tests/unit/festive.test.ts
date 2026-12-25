import { describe, expect, it } from 'vitest';
import { festiveKind, hatWearers, isFestiveSeason } from '../../src/canvas/festive';

describe('New Year decorations', () => {
  it('are on from 25 December to 14 January and off the rest of the year', () => {
    const on = (y: number, m: number, d: number) => isFestiveSeason(new Date(y, m - 1, d, 12));
    expect([on(2026, 12, 25), on(2026, 12, 31), on(2027, 1, 1), on(2027, 1, 14)]).toEqual([true, true, true, true]);
    expect([on(2026, 12, 24), on(2027, 1, 15), on(2027, 7, 1), on(2027, 11, 20)]).toEqual([false, false, false, false]);
  });

  it('every set of coins gets both hats and gifts, however short', () => {
    // these four all drew a gift: a watchlist without a single hat
    expect(hatWearers(['dash', 'aptos', 'filecoin', 'fetch-ai']).size).toBe(2);
    for (let n = 2; n <= 60; n++) {
      for (let k = 0; k < 20; k++) {
        const hats = hatWearers(Array.from({ length: n }, (_, i) => `coin-${k}-${i}`)).size;
        expect(hats).toBeGreaterThanOrEqual(Math.ceil(n * 0.4));
        expect(n - hats).toBeGreaterThanOrEqual(1);
      }
    }
    expect(hatWearers(['dash']).size).toBe(1);
    expect(hatWearers([]).size).toBe(0);
  });

  it('the same coins keep their decoration in any order', () => {
    const ids = Array.from({ length: 30 }, (_, i) => `coin-${i}`);
    expect(hatWearers([...ids].reverse())).toEqual(hatWearers(ids));
  });

  it('a badged coin wears the hat between its badges', () => {
    expect([festiveKind(true, false), festiveKind(true, true), festiveKind(false, true)]).toEqual(['hat', 'hat-top', 'gift']);
  });
});
