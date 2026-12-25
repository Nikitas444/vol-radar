import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n';
import { cx, Icon } from './ui';

/**
 * Where to open a menu for `el`: a dropdown anchored under it on ≥640px screens,
 * `null` on phones (→ bottom sheet within thumb reach).
 */
export function anchorFor(el: HTMLElement | null, align: 'left' | 'right'): CSSProperties | null {
  if (!el || !window.matchMedia('(min-width: 640px)').matches) return null;
  const r = el.getBoundingClientRect();
  // `align` is the side in a left-to-right layout; a right-to-left page mirrors it with the controls
  const side = document.documentElement.dir === 'rtl' ? (align === 'left' ? 'right' : 'left') : align;
  return side === 'right'
    ? { top: r.bottom + 6, right: Math.max(8, window.innerWidth - r.right) }
    : { top: r.bottom + 6, left: Math.max(8, r.left) };
}

interface PopoverProps {
  anchor: CSSProperties | null;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** dropdown width class on desktop */
  widthClass?: string;
  /** don't close on resize (forms: the phone keyboard resizes the viewport) */
  keepOnResize?: boolean;
  /** a list to pick from, or a panel with controls */
  role?: 'listbox' | 'dialog';
}

/** Rendered in a portal: the panels' backdrop-filter would otherwise trap `position: fixed`. */
export function Popover({ anchor, title, onClose, children, widthClass = 'w-48', keepOnResize, role = 'listbox' }: PopoverProps) {
  const { t } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    if (!keepOnResize) window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose, keepOnResize]);

  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label={t('close')}
        onClick={onClose}
        className={cx('absolute inset-0', anchor ? 'cursor-default' : 'bg-black/50')}
      />
      <div
        role={role}
        aria-label={title}
        style={anchor ?? undefined}
        className={cx(
          'glass absolute p-1.5',
          anchor
            ? cx(widthClass, 'max-h-[70dvh] overflow-y-auto rounded-xl')
            : 'animate-sheet-in inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-3xl px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]',
        )}
      >
        {!anchor && (
          <div className="mb-1 flex items-center justify-between px-2 pt-1">
            <span className="text-[13px] font-semibold text-slate-400">{title}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="rounded-lg p-2.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <Icon.X />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

interface OptionProps {
  active: boolean;
  sheet: boolean;
  onSelect: () => void;
  children: ReactNode;
  lang?: string;
}

export function PopoverOption({ active, sheet, onSelect, children, lang }: OptionProps) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      lang={lang}
      onClick={onSelect}
      className={cx(
        'flex w-full items-center gap-3 rounded-lg px-3 text-start font-semibold transition-colors',
        sheet ? 'h-12 text-[15px]' : 'h-9 text-[13px]',
        active ? 'bg-up/15 text-white' : 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
      )}
    >
      {children}
      {active && <Icon.Check width={16} height={16} className="shrink-0 text-up" />}
    </button>
  );
}
