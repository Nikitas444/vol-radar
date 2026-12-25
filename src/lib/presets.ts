import type { Coin, Timeframe } from '../types/market';
import { t } from '../i18n';
import { quantumInfo } from './quantum';
import { isHot } from './metrics';
import { trendPosition, type TrendIndex } from './trending';

export type PresetId = 'top100' | 'hot' | 'trending' | 'gainers' | 'losers' | 'ai' | 'meme' | 'l1' | 'quantum' | 'watchlist';

export const PRESET_IDS: PresetId[] = ['top100', 'hot', 'trending', 'gainers', 'losers', 'ai', 'meme', 'l1', 'quantum', 'watchlist'];

const AI_DEPIN = new Set([
  'TAO', 'FET', 'RENDER', 'RNDR', 'NEAR', 'ICP', 'FIL', 'AR', 'AKT', 'GRT', 'WLD', 'AIOZ', 'IO', 'THETA', 'HNT',
  'IOTX', 'VIRTUAL', 'AI16Z', 'ARKM', 'OCEAN', 'AGIX', 'PRIME', 'GLM', 'JASMY', 'POKT', 'ATH', 'KAITO', 'IP',
  'GRASS', 'AIXBT', 'COOKIE', 'TFUEL', 'NOS', 'PAAL', 'GRIFFAIN', 'ZEREBRO', 'NMR', 'CTXC', 'PHB', 'MASA', 'SPEC',
  'DEEP', 'IQ', 'GEOD', 'DIMO', 'XYO', 'MOBILE', 'ROSE', 'LPT', 'STORJ', 'SC', 'ANKR', 'FLUX', 'PEAQ', 'ALEO', 'W',
]);

const MEMES = new Set([
  'DOGE', 'SHIB', 'PEPE', 'WIF', 'BONK', 'FLOKI', 'TRUMP', 'BRETT', 'POPCAT', 'MOG', 'FARTCOIN', 'SPX', 'PENGU',
  'NEIRO', 'TURBO', 'MEW', 'BOME', 'DOGS', 'PNUT', 'GOAT', 'MOODENG', 'BABYDOGE', 'CAT', 'MELANIA', 'MEME', 'PEOPLE',
  'WEN', 'MYRO', 'SLERF', 'BABY', 'DEGEN', 'TOSHI', 'MOCHI', 'LADYS', 'COQ', 'ELON', 'CHILLGUY', 'GIGA', 'SUNDOG',
  'APU', 'PONKE', 'BOOK', 'HIPPO', 'ACT', 'LOFI', 'PUMP', 'USELESS', 'BANANA', 'BITCOIN', 'MUBARAK', 'TST', 'BROCCOLI',
]);

const LAYER1 = new Set([
  'BTC', 'ETH', 'SOL', 'BNB', 'ADA', 'AVAX', 'DOT', 'TRX', 'TON', 'NEAR', 'APT', 'SUI', 'SEI', 'ATOM', 'ALGO', 'XTZ',
  'EGLD', 'HBAR', 'ICP', 'KAS', 'XLM', 'XRP', 'LTC', 'BCH', 'ETC', 'FTM', 'S', 'INJ', 'TIA', 'HYPE', 'KAIA', 'FLOW',
  'MINA', 'XMR', 'VET', 'BERA', 'ZEC', 'DASH', 'XDC', 'IOTA', 'EOS', 'NEO', 'QNT', 'CRO', 'KAVA', 'CFX', 'CORE',
  'ROSE', 'ONE', 'ZIL', 'WAVES', 'XEC', 'BSV', 'ASTR', 'MOVE', 'ZETA', 'MNT', 'PI', 'FLR', 'STX', 'MON', 'BTT',
]);

export interface PresetContext {
  tf: Timeframe;
  watchlist: ReadonlySet<string>;
  hideStables: boolean;
  /** CoinGecko trending searches; without it the «trending» preset is empty */
  trends?: TrendIndex;
}

export function applyPreset(coins: Coin[], preset: PresetId, ctx: PresetContext): Coin[] {
  const base = ctx.hideStables ? coins.filter((c) => !c.isStable) : coins;
  const ch = (c: Coin) => c.change[ctx.tf] ?? 0;
  switch (preset) {
    case 'top100':
      return [...base].sort((a, b) => a.rank - b.rank).slice(0, 100);
    case 'hot':
      return base.filter(isHot);
    case 'trending': {
      // most searched first, whatever the market cap
      const trends = ctx.trends;
      if (!trends) return [];
      const pos = (c: Coin) => trendPosition(c, trends) ?? Infinity;
      return base.filter((c) => pos(c) !== Infinity).sort((a, b) => pos(a) - pos(b));
    }
    case 'gainers':
      return base.filter((c) => ch(c) > 0).sort((a, b) => ch(b) - ch(a));
    case 'losers':
      return base.filter((c) => ch(c) < 0).sort((a, b) => ch(a) - ch(b));
    case 'ai':
      return base.filter((c) => AI_DEPIN.has(c.symbol));
    case 'meme':
      return base.filter((c) => MEMES.has(c.symbol));
    case 'l1':
      return base.filter((c) => LAYER1.has(c.symbol));
    case 'quantum': {
      // ready first, then those still testing; inside each group by market cap
      const testing = (c: Coin) => Number(quantumInfo(c)!.stage === 'testing');
      return base.filter((c) => quantumInfo(c)).sort((a, b) => testing(a) - testing(b) || a.rank - b.rank);
    }
    case 'watchlist':
      // watchlist is explicit — always show starred coins, stablecoins included
      return coins.filter((c) => ctx.watchlist.has(c.symbol));
  }
}

/** plain average move over the period, as on cryptobubbles.net; coins without data are left out, null = nothing to average */
export function averageChange(coins: Coin[], tf: Timeframe): number | null {
  let sum = 0;
  let n = 0;
  for (const c of coins) {
    const v = c.change[tf];
    if (v === null || v === undefined || !Number.isFinite(v)) continue;
    sum += v;
    n++;
  }
  return n ? sum / n : null;
}

/** translated in the current language */
export const presetLabel = (id: PresetId): string => t(`preset.${id}`);
