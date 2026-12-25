import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PALETTE_IDS, PALETTES } from '../canvas/colors';
import { sound } from '../fx/sound';
import { sitePath, useI18n } from '../i18n';
import type { Prefs } from '../lib/prefs';
import { anchorFor, Popover } from './Popover';
import { cx, Icon } from './ui';

interface Props {
  prefs: Prefs;
  onPrefs: (p: Partial<Prefs>) => void;
  onDemo: () => void;
  /** bubbles are on screen: the demo has something to burst */
  canDemo: boolean;
  onAir: () => void;
  className?: string;
}

/** Gear: colours, live prices, events, sound. Dropdown on desktop, bottom sheet on phones. */
export function SettingsMenu({ prefs, onPrefs, onDemo, canDemo, onAir, className }: Props) {
  const { t, lang } = useI18n();
  const btnRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<CSSProperties | null>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('set.title')}
        title={t('set.title')}
        onClick={() => {
          setAnchor(anchorFor(btnRef.current, 'right'));
          setOpen(!open);
        }}
        className={cx(
          'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors sm:h-9 sm:w-9',
          open ? 'border-up bg-up text-[#101010]' : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] hover:text-white',
          className,
        )}
      >
        <Icon.Sliders />
      </button>
      {open && (
        <Popover anchor={anchor} title={t('set.title')} onClose={close} widthClass="w-80" role="dialog">
          <div className="flex flex-col gap-1 p-1.5">
            <div className="px-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{t('set.palette')}</div>
            <div role="radiogroup" aria-label={t('set.palette')} className="mb-1 grid grid-cols-3 gap-1.5">
              {PALETTE_IDS.map((id) => {
                const on = prefs.palette === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onPrefs({ palette: id })}
                    className={cx(
                      'flex flex-col items-center gap-1.5 rounded-lg border px-1 py-2 text-[11px] leading-tight font-semibold',
                      on ? 'border-white/40 bg-white/[0.08] text-white' : 'border-white/[0.07] text-slate-400 hover:bg-white/[0.05] hover:text-white',
                    )}
                  >
                    <span className="flex gap-1">
                      {[PALETTES[id].up, PALETTES[id].down].map((c) => (
                        <span
                          key={c.join()}
                          className="h-6 w-6 rounded-full"
                          style={{ background: `radial-gradient(circle, rgba(${c.join()},.1) 45%, rgb(${c.join()}) 100%)` }}
                        />
                      ))}
                    </span>
                    {t(`pal.${id}`)}
                  </button>
                );
              })}
            </div>
            <Toggle on={prefs.live} onChange={(v) => onPrefs({ live: v })} label={t('set.live')} hint={t('set.live.hint')} />
            <Toggle on={prefs.events} onChange={(v) => onPrefs({ events: v })} label={t('set.events')} hint={t('set.events.hint')} />
            <Toggle
              on={prefs.sound}
              onChange={(v) => {
                if (v) sound.unlock();
                onPrefs({ sound: v });
              }}
              label={t('set.sound')}
            />
            <div className="mt-1 flex gap-1.5">
              <Action
                disabled={!canDemo}
                onClick={() => {
                  sound.unlock();
                  setOpen(false);
                  onDemo();
                }}
              >
                ✨ {t('set.demo')}
              </Action>
              {/* phones have no room for it in the header */}
              <Action
                className="sm:hidden"
                onClick={() => {
                  setOpen(false);
                  onAir();
                }}
              >
                <Icon.Cast /> {t('air')}
              </Action>
            </div>
            <a href={sitePath(lang, 'guide')} className="mt-1 rounded-lg px-1.5 py-2 text-[13px] font-semibold text-slate-400 hover:bg-white/[0.05] hover:text-white">
              {t('guide.link')}
            </a>
          </div>
        </Popover>
      )}
    </>
  );
}

function Action({ children, onClick, disabled, className }: { children: ReactNode; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.07] px-2 text-[13px] font-semibold text-slate-200 hover:bg-white/[0.12] hover:text-white disabled:opacity-40 sm:h-9',
        className,
      )}
    >
      {children}
    </button>
  );
}

function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="flex min-h-11 w-full items-center gap-3 rounded-lg px-1.5 py-1.5 text-start hover:bg-white/[0.05]"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-slate-100">{label}</span>
        {hint && <span className="block text-[11px] leading-snug text-slate-500">{hint}</span>}
      </span>
      <span className={cx('flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors', on ? 'justify-end bg-up' : 'justify-start bg-white/15')}>
        <span className="h-4 w-4 rounded-full bg-white" />
      </span>
    </button>
  );
}
