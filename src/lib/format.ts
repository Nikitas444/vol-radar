export function formatPrice(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p === 0) return '$0';
  if (p >= 1000) return '$' + p.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (p >= 1) return '$' + p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 0.01) return '$' + p.toFixed(4);
  const digits = Math.min(12, Math.ceil(-Math.log10(p)) + 3);
  return '$' + p.toFixed(digits);
}

export function formatCompact(n: number, prefix = '$'): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ];
  for (const [v, s] of units) {
    if (abs >= v) {
      const x = n / v;
      return `${prefix}${x.toFixed(Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 10 ? 1 : 2)}${s}`;
    }
  }
  return `${prefix}${n.toFixed(0)}`;
}

export function formatPct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  const abs = Math.abs(n);
  return `${sign}${abs.toFixed(abs >= 100 ? 0 : digits)}%`;
}

export function formatRatio(r: number): string {
  if (!Number.isFinite(r)) return '—';
  const pct = r * 100;
  return `${pct.toFixed(pct < 10 ? 1 : 0)}%`;
}

export function timeAgo(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

export function changeClass(n: number | null | undefined): string {
  if (n === null || n === undefined || Math.abs(n) < 0.005) return 'text-slate-400';
  return n > 0 ? 'text-up' : 'text-down';
}
