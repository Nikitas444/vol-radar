import type { ReactNode, SVGProps } from 'react';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export type Tone = 'up' | 'down' | 'neutral';

interface SegmentedProps<T extends string> {
  value: T;
  /** `tone` colours the label like cryptobubbles.net does for timeframes: green = market up, red = down */
  options: { value: T; label: ReactNode; title?: string; tone?: Tone }[];
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
  className?: string;
  ariaLabel: string;
  /** phones: stretch to share the row with siblings and tighten paddings instead of overflowing */
  fill?: boolean;
}

export function Segmented<T extends string>({ value, options, onChange, size = 'md', className, ariaLabel, fill }: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cx('glass-inset flex shrink-0 rounded-xl p-0.5', fill && 'max-sm:min-w-0 max-sm:flex-auto max-sm:shrink', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        const tone = o.tone ?? 'neutral';
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cx(
              'rounded-[9px] font-semibold whitespace-nowrap transition-colors',
              fill && 'max-sm:min-w-0 max-sm:flex-auto max-sm:px-1.5',
              size === 'sm' ? 'h-9 min-w-10 px-2.5 text-xs sm:h-8 sm:min-w-0' : 'h-10 px-2 text-[13px] max-[379px]:px-1.5 max-[379px]:text-[12px] sm:h-9 sm:px-3',
              active
                ? tone === 'down'
                  ? 'bg-down text-[#101010]'
                  : 'bg-up text-[#101010]'
                : tone === 'up'
                  ? 'text-up-ink hover:bg-white/5'
                  : tone === 'down'
                    ? 'text-down-ink hover:bg-white/5'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

interface IconButtonProps {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  showLabel?: boolean;
  /** longer tooltip than the label */
  title?: string;
}

export function IconButton({ label, onClick, children, active, disabled, className, showLabel, title }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title ?? label}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cx(
        'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:h-9',
        showLabel ? 'px-3' : 'w-10 sm:w-9',
        active
          ? 'border-up bg-up text-[#101010]'
          : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white',
        className,
      )}
    >
      {children}
      {showLabel && <span>{label}</span>}
    </button>
  );
}

type IconProps = SVGProps<SVGSVGElement>;
const base = (p: IconProps): IconProps => ({
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  ...p,
});

export const Icon = {
  Search: (p: IconProps) => (
    <svg {...base(p)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  ),
  Refresh: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  ),
  Pause: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11" />
      <path d="m9 3 3 3 3-3M9 21l3-3 3 3" />
    </svg>
  ),
  ZoomOut: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </svg>
  ),
  Play: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M7 4v16l13-8z" />
    </svg>
  ),
  Share: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M12 3v12M7 8l5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  ),
  Star: ({ filled, ...p }: IconProps & { filled?: boolean }) => (
    <svg {...base(p)} fill={filled ? 'currentColor' : 'none'}>
      <path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.43 1.07 6.27L12 17.13 6.38 20.1l1.07-6.27L2.9 9.4l6.3-.9z" />
    </svg>
  ),
  X: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  Plus: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  Pencil: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  ),
  Trash: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
    </svg>
  ),
  Reset: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
    </svg>
  ),
  ArrowLeft: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  ),
  ArrowRight: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M9 18l6-6-6-6" />
    </svg>
  ),
  Minus: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M5 12h14" />
    </svg>
  ),
  Target: (p: IconProps) => (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  External: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  ),
  Download: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
    </svg>
  ),
  Copy: (p: IconProps) => (
    <svg {...base(p)}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  ),
  Globe: (p: IconProps) => (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  ),
  ChevronDown: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  Check: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  ),
  Sliders: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="3" />
      <circle cx="8" cy="17" r="3" />
    </svg>
  ),
  Cast: (p: IconProps) => (
    <svg {...base(p)}>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M10.500 8.200v5l4-2.500z" />
    </svg>
  ),
  Flame: (p: IconProps) => (
    <svg {...base(p)}>
      <path d="M12 22c4 0 7-2.7 7-7 0-3.5-2.5-6-4-8-.5 2-1.5 3-3 3 0-3-1-6-4-8 0 4-5 7-5 13 0 4.3 3 7 9 7z" />
    </svg>
  ),
};
