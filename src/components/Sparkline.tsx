import { useId, useMemo } from 'react';
import { formatPrice } from '../lib/format';

interface Props {
  data: number[];
  width?: number;
  height?: number;
}

export function Sparkline({ data, width = 320, height = 96 }: Props) {
  const gid = useId();
  const geo = useMemo(() => {
    if (data.length < 2) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || max * 0.01 || 1;
    const padY = 6;
    const pts = data.map((v, i) => [
      (i / (data.length - 1)) * width,
      padY + (1 - (v - min) / span) * (height - padY * 2),
    ]);
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
    const area = `${line}L${width},${height}L0,${height}Z`;
    const up = data[data.length - 1] >= data[0];
    return { line, area, up, min, max, last: pts[pts.length - 1] };
  }, [data, width, height]);

  if (!geo) return <div className="h-24 text-center text-xs text-slate-500">No price history</div>;
  const color = geo.up ? '#10e08a' : '#f4345a';

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full" preserveAspectRatio="none" role="img" aria-label="7 day price chart">
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={geo.area} fill={`url(#${gid})`} />
        <path d={geo.line} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="pointer-events-none absolute top-0 right-0 text-[10px] text-slate-500 tabular-nums">H {formatPrice(geo.max)}</div>
      <div className="pointer-events-none absolute right-0 bottom-0 text-[10px] text-slate-500 tabular-nums">L {formatPrice(geo.min)}</div>
    </div>
  );
}
