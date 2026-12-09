import type { Coin, Timeframe } from '../types/market';
import { t } from '../i18n';
import { HOT_1H, HOT_RATIO } from './constants';

export const volRatio = (c: Coin): number => (c.marketCap > 0 ? c.volume24h / c.marketCap : 0);

export const changeOf = (c: Coin, tf: Timeframe): number | null => c.change[tf];

export function isHot(c: Coin): boolean {
  if (c.isStable) return false;
  return volRatio(c) > HOT_RATIO || Math.abs(c.change['1h'] ?? 0) >= HOT_1H;
}

export function hotReason(c: Coin): string | null {
  if (c.isStable) return null;
  const reasons: string[] = [];
  if (volRatio(c) > HOT_RATIO) reasons.push(t('hot.turnover'));
  if (Math.abs(c.change['1h'] ?? 0) >= HOT_1H) reasons.push(t('hot.move1h'));
  return reasons.length ? reasons.join(' + ') : null;
}

export function searchCoins(coins: Coin[], query: string, limit = 8): Coin[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored: [number, Coin][] = [];
  for (const c of coins) {
    const sym = c.symbol.toLowerCase();
    const name = c.name.toLowerCase();
    let score = -1;
    if (sym === q) score = 100;
    else if (sym.startsWith(q)) score = 80 - sym.length;
    else if (name.startsWith(q)) score = 60;
    else if (name.includes(q)) score = 40;
    else if (sym.includes(q)) score = 30;
    if (score >= 0) scored.push([score - c.rank / 1000, c]);
  }
  return scored
    .sort((a, b) => b[0] - a[0])
    .slice(0, limit)
    .map(([, c]) => c);
}
