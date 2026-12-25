import { getLocale, isRtl } from '../i18n';

/**
 * Right-to-left pages: a number is wrapped in a first-strong isolate (FSI … PDI), so the bidi
 * algorithm cannot tear it apart — «+4.2%» would otherwise show as «4.2%+» in Arabic text.
 * The marks are invisible, also on canvas.
 */
const iso = (s: string): string => (isRtl() ? `\u2068${s}\u2069` : s);
/** a rank range («1–100») drawn inside right-to-left text: kept left to right */
export const isoRange = (s: string): string => (isRtl() ? `\u2066${s}\u2069` : s);
/** Arabic CLDR data writes "US$": the plain dollar sign reads the same as on every other page */
const money = (s: string): string => iso(s.replace('US$', '$'));

// Intl formatters are expensive to build and the canvas formats ~150 labels per frame: cache them per locale+options
const cache = new Map<string, Intl.NumberFormat>();
function nf(opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  const locale = getLocale();
  const key = locale + JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts);
    cache.set(key, f);
  }
  return f;
}

const usd = (digits: number, minDigits = digits): Intl.NumberFormatOptions => ({
  style: 'currency',
  currency: 'USD',
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: minDigits,
  maximumFractionDigits: digits,
});

export function formatPrice(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p === 0) return money(nf(usd(0)).format(0));
  if (p >= 1000) return money(nf(usd(0)).format(p));
  if (p >= 1) return money(nf(usd(2)).format(p));
  if (p >= 0.01) return money(nf(usd(4)).format(p));
  const digits = Math.min(12, Math.ceil(-Math.log10(p)) + 3);
  return money(nf(usd(digits)).format(p));
}

/** $1.23B / 1,23 млрд $ / 1,23 Mrd. $ — locale-aware short scale */
export function formatCompact(n: number, currency = true): string {
  if (!Number.isFinite(n)) return '—';
  return money(
    nf({
      notation: 'compact',
      maximumSignificantDigits: 3,
      ...(currency ? { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' } : {}),
    }).format(n),
  );
}

export function formatPct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  const abs = Math.abs(n);
  const d = abs >= 100 ? 0 : digits;
  return iso(`${sign}${nf({ minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }).format(abs)}%`);
}

/** group averages are often a fraction of a percent: two digits below 1% */
export const formatAvg = (n: number | null): string => formatPct(n, n !== null && Math.abs(n) < 1 ? 2 : 1);

export function formatRatio(r: number): string {
  if (!Number.isFinite(r)) return '—';
  const pct = r * 100;
  const d = pct < 10 ? 1 : 0;
  return iso(`${nf({ minimumFractionDigits: d, maximumFractionDigits: d }).format(pct)}%`);
}

const rtfCache = new Map<string, Intl.RelativeTimeFormat>();
/** "23 sec. ago" / "hace 23 s" / "23 сек. назад" — grammar handled by Intl ('narrow' is "-23 s" in fr/ru) */
export function timeAgo(ms: number): string {
  const locale = getLocale();
  let rtf = rtfCache.get(locale);
  if (!rtf) {
    rtf = new Intl.RelativeTimeFormat(locale, { style: 'short', numeric: 'always' });
    rtfCache.set(locale, rtf);
  }
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return rtf.format(-s, 'second');
  const m = Math.floor(s / 60);
  if (m < 60) return rtf.format(-m, 'minute');
  return rtf.format(-Math.floor(m / 60), 'hour');
}

export function changeClass(n: number | null | undefined): string {
  if (n === null || n === undefined || Math.abs(n) < 0.005) return 'text-slate-400';
  return n > 0 ? 'text-up' : 'text-down';
}
