import { useCallback, useRef, useState, type CSSProperties } from 'react';
import { HTML_LANG, isRtl, LANG_NAME, LANGS, useI18n } from '../i18n';
import { anchorFor, Popover, PopoverOption } from './Popover';
import { cx, Icon } from './ui';

/** Language picker: dropdown on desktop, bottom sheet on phones. */
export function LangSwitch({ className }: { className?: string }) {
  const { lang, t, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<CSSProperties | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (open) return setOpen(false);
          setAnchor(anchorFor(btnRef.current, 'right'));
          setOpen(true);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('lang.label')}: ${LANG_NAME[lang]}`}
        title={t('lang.label')}
        className={cx(
          'inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-xl border px-2 text-[12px] font-bold tracking-wide uppercase transition-colors sm:h-9',
          open ? 'border-up bg-up text-[#101010]' : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white',
          className,
        )}
      >
        <Icon.Globe width={15} height={15} className="hidden md:block" />
        {lang}
      </button>
      {open && (
        <Popover anchor={anchor} title={t('lang.label')} onClose={close}>
          {LANGS.map((l) => (
            <PopoverOption
              key={l}
              lang={HTML_LANG[l]}
              active={l === lang}
              sheet={!anchor}
              onSelect={() => {
                setLang(l);
                setOpen(false);
              }}
            >
              <span className={cx('w-6 text-[11px] font-bold uppercase', l === lang ? 'text-up' : 'text-slate-500')}>{l}</span>
              <span className="flex-1" lang={HTML_LANG[l]} dir={isRtl(l) ? 'rtl' : 'ltr'}>
                {LANG_NAME[l]}
              </span>
              {isRtl(l) && <span className="rounded border border-white/10 px-1 text-[9px] font-bold tracking-wide text-slate-500">RTL</span>}
            </PopoverOption>
          ))}
        </Popover>
      )}
    </>
  );
}
