import { isPalette, type PaletteId } from '../canvas/colors';

/** look and effects, kept apart from the tabs / filters settings */
export interface Prefs {
  palette: PaletteId;
  /** prices from Binance between the minute snapshots */
  live: boolean;
  /** fireworks and waves on sharp moves */
  events: boolean;
  sound: boolean;
}

export const DEFAULT_PREFS: Prefs = { palette: 'classic', live: true, events: true, sound: true };

export function sanitizePrefs(raw: unknown): Prefs {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const bool = (k: 'live' | 'events' | 'sound') => (typeof o[k] === 'boolean' ? (o[k] as boolean) : DEFAULT_PREFS[k]);
  return { palette: isPalette(o.palette) ? o.palette : DEFAULT_PREFS.palette, live: bool('live'), events: bool('events'), sound: bool('sound') };
}
