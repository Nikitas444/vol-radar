import { describe, expect, it } from 'vitest';
import { festiveFor, isFestiveSeason } from '../../src/canvas/festive';

describe('New Year decorations', () => {
  it('are on from 25 December to 14 January and off the rest of the year', () => {
    const on = (y: number, m: number, d: number) => isFestiveSeason(new Date(y, m - 1, d, 12));
    expect([on(2026, 12, 25), on(2026, 12, 31), on(2027, 1, 1), on(2027, 1, 14)]).toEqual([true, true, true, true]);
    expect([on(2026, 12, 24), on(2027, 1, 15), on(2027, 7, 1), on(2027, 11, 20)]).toEqual([false, false, false, false]);
  });

  it('a coin always wears the same one, both kinds are in use, with badges (the watchlist) too', () => {
    const ids = Array.from({ length: 60 }, (_, i) => `coin-${i}`);
    const kinds = ids.map((id) => festiveFor(id, false));
    expect(kinds).toEqual(ids.map((id) => festiveFor(id, false)));
    expect(new Set(kinds)).toEqual(new Set(['hat', 'gift']));
    // starred / trending: the same decoration, only the hat moves out of the badges' way
    expect(ids.map((id) => festiveFor(id, true))).toEqual(kinds.map((k) => (k === 'hat' ? 'hat-top' : k)));
  });
});
