import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { PricePoint } from '../lib/api';
import { formatPrice } from '../lib/format';
import { getPalette } from '../canvas/colors';
import { getLocale, useI18n } from '../i18n';

interface Props {
  points: PricePoint[];
  days: number;
}

const PAD = { l: 6, r: 70, t: 18, b: 26 };

function niceTicks(min: number, max: number, count: number): number[] {
  const span = max - min;
  if (span <= 0) return [min];
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-12; v += step) out.push(v);
  return out;
}

/** Interactive SVG price chart: area + line, high/low marks, last-price tag, hover / touch scrubbing. */
export function PriceChart({ points, days }: Props) {
  const { t, lang } = useI18n();
  const { chartUp: UP, chartDown: DOWN } = getPalette();
  const gid = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    const { w, h } = size;
    if (points.length < 2 || w < 60 || h < 60) return null;
    const prices = points.map((p) => p[1]);
    let lo = Math.min(...prices);
    let hi = Math.max(...prices);
    const iLo = prices.indexOf(lo);
    const iHi = prices.indexOf(hi);
    const pad = (hi - lo || hi * 0.01 || 1) * 0.08;
    const yMin = lo - pad;
    const yMax = hi + pad;
    const t0 = points[0][0];
    const t1 = points[points.length - 1][0];
    const iw = w - PAD.l - PAD.r;
    const ih = h - PAD.t - PAD.b;
    const x = (tm: number) => PAD.l + ((tm - t0) / (t1 - t0 || 1)) * iw;
    const y = (v: number) => PAD.t + (1 - (v - yMin) / (yMax - yMin)) * ih;
    const xy = points.map(([tm, v]) => [x(tm), y(v)] as const);
    const line = xy.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join('');
    const area = `${line}L${xy[xy.length - 1][0].toFixed(1)},${PAD.t + ih}L${PAD.l},${PAD.t + ih}Z`;
    const up = prices[prices.length - 1] >= prices[0];
    const yTicks = niceTicks(yMin, yMax, Math.max(3, Math.floor(ih / 70)));
    const xCount = Math.max(2, Math.floor(iw / 110));
    const xTicks = Array.from({ length: xCount }, (_, i) => t0 + ((t1 - t0) * (i + 0.5)) / xCount);
    lo = prices[iLo];
    hi = prices[iHi];
    return { w, h, ih, iw, x, y, xy, line, area, up, yTicks, xTicks, lo, hi, iLo, iHi, base: y(prices[0]) };
  }, [points, size]);

  const fmtX = useMemo(() => {
    const opts: Intl.DateTimeFormatOptions =
      days <= 1 ? { hour: '2-digit', minute: '2-digit' } : days <= 30 ? { day: 'numeric', month: 'short' } : { month: 'short', year: '2-digit' };
    return new Intl.DateTimeFormat(getLocale(), opts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, lang]);
  const fmtTip = useMemo(
    () =>
      new Intl.DateTimeFormat(getLocale(), days <= 7 ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [days, lang],
  );

  const onMove = (clientX: number) => {
    if (!geo || !boxRef.current) return;
    const rx = clientX - boxRef.current.getBoundingClientRect().left;
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < geo.xy.length; i++) {
      const d = Math.abs(geo.xy[i][0] - rx);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    setHover(best);
  };

  const color = geo?.up ? UP : DOWN;
  const last = geo ? geo.xy[geo.xy.length - 1] : null;
  const hv = geo && hover !== null ? { p: points[hover], xy: geo.xy[hover] } : null;

  return (
    <div
      ref={boxRef}
      className="relative h-full min-h-48 w-full touch-pan-y select-none"
      onPointerMove={(e) => onMove(e.clientX)}
      onPointerDown={(e) => onMove(e.clientX)}
      onPointerLeave={() => setHover(null)}
    >
      {geo && (
        <svg width={geo.w} height={geo.h} className="absolute inset-0" role="img" direction="ltr">
          <defs>
            <linearGradient id={`${gid}-a`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.28" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {geo.yTicks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={geo.w - PAD.r} y1={geo.y(v)} y2={geo.y(v)} stroke="rgba(255,255,255,0.06)" />
              <text x={geo.w - PAD.r + 8} y={geo.y(v) + 4} fill="rgba(148,163,184,0.75)" fontSize="11" className="tabular-nums">
                {formatPrice(v)}
              </text>
            </g>
          ))}
          {geo.xTicks.map((tm) => (
            <text key={tm} x={geo.x(tm)} y={geo.h - 8} fill="rgba(148,163,184,0.7)" fontSize="11" textAnchor="middle">
              {fmtX.format(tm)}
            </text>
          ))}
          <line x1={PAD.l} x2={geo.w - PAD.r} y1={geo.base} y2={geo.base} stroke="rgba(255,255,255,0.22)" strokeDasharray="2 4" />
          <path d={geo.area} fill={`url(#${gid}-a)`} />
          <path d={geo.line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

          {/* high / low */}
          {[
            { i: geo.iHi, v: geo.hi, dy: -8 },
            { i: geo.iLo, v: geo.lo, dy: 16 },
          ].map(({ i, v, dy }) => {
            const [px, py] = geo.xy[i];
            const anchor = px > geo.w - PAD.r - 60 ? 'end' : px < 60 ? 'start' : 'middle';
            return (
              <g key={dy}>
                <circle cx={px} cy={py} r="3" fill={color} />
                <text x={px} y={py + dy} fill="#e2e8f0" fontSize="11" fontWeight="600" textAnchor={anchor} className="tabular-nums">
                  {dy < 0 ? t('chart.high') : t('chart.low')} {formatPrice(v)}
                </text>
              </g>
            );
          })}

          {/* last price tag */}
          {last && (
            <g>
              <circle cx={last[0]} cy={last[1]} r="4" fill={color} />
              <circle cx={last[0]} cy={last[1]} r="8" fill={color} opacity="0.25" />
              <rect x={geo.w - PAD.r + 2} y={last[1] - 10} width={PAD.r - 4} height="20" rx="4" fill={color} />
              <text x={geo.w - PAD.r + 8} y={last[1] + 4} fill="#0b0b0b" fontSize="11" fontWeight="700" className="tabular-nums">
                {formatPrice(points[points.length - 1][1])}
              </text>
            </g>
          )}

          {/* crosshair */}
          {hv && (
            <g pointerEvents="none">
              <line x1={hv.xy[0]} x2={hv.xy[0]} y1={PAD.t} y2={PAD.t + geo.ih} stroke="rgba(255,255,255,0.35)" />
              <circle cx={hv.xy[0]} cy={hv.xy[1]} r="4.5" fill="#fff" stroke={color} strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {hv && geo && (
        <div
          className="pointer-events-none absolute top-1 rounded-lg border border-white/10 bg-[#1b1b1b]/95 px-2.5 py-1.5 text-[12px] shadow-lg"
          style={{ left: Math.min(Math.max(hv.xy[0] - 70, 4), geo.w - PAD.r - 140) }}
        >
          <div className="font-bold text-white tabular-nums">{formatPrice(hv.p[1])}</div>
          <div className="text-[11px] text-slate-400">{fmtTip.format(hv.p[0])}</div>
        </div>
      )}
    </div>
  );
}
