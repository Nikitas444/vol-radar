import { useSyncExternalStore } from 'react';
import { en, type Dict, type Key } from './en';
import { es } from './es';
import { pt } from './pt';
import { fr } from './fr';
import { de } from './de';
import { ru } from './ru';

export type { Key };

export const LANGS = ['en', 'es', 'pt', 'fr', 'de', 'ru'] as const;
export type Lang = (typeof LANGS)[number];

/** each language is named in itself, so a user can always find their own */
export const LANG_NAME: Record<Lang, string> = {
  en: 'English',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  de: 'Deutsch',
  ru: 'Русский',
};

/** BCP-47 locale used for numbers, dates and relative time */
const LOCALE: Record<Lang, string> = {
  en: 'en-US',
  es: 'es-ES',
  pt: 'pt-BR',
  fr: 'fr-FR',
  de: 'de-DE',
  ru: 'ru-RU',
};

export const DICTS: Record<Lang, Dict> = { en, es, pt, fr, de, ru };
const STORAGE_KEY = 'vol-radar:lang';

const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);

/**
 * Language pages for search engines: /es/ /pt/ /fr/ /de/ /ru/ (English lives at /).
 * Returns the language such a path names, or null on / and on any other path.
 */
export function pathLang(pathname: string): Lang | null {
  const seg = pathname.split('/')[1]?.toLowerCase();
  return isLang(seg) && seg !== 'en' ? seg : null;
}

/** language page (/ru/) → ?lang= → saved choice → browser languages → English */
function detect(): Lang {
  if (typeof window === 'undefined') return 'en';
  // a visitor who opened /ru/ from search must get the page they were promised
  const fromPath = pathLang(window.location.pathname);
  if (fromPath) return fromPath;
  try {
    const q = new URLSearchParams(window.location.search).get('lang')?.toLowerCase().slice(0, 2);
    if (isLang(q)) {
      window.localStorage.setItem(STORAGE_KEY, q);
      return q;
    }
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* private mode — fall through to the browser language */
  }
  for (const l of navigator.languages ?? [navigator.language]) {
    const code = l?.toLowerCase().slice(0, 2);
    if (isLang(code)) return code;
  }
  return 'en';
}

let current: Lang = detect();
const listeners = new Set<() => void>();

function applyDocument(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
  document.title = t('app.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('app.description'));
}
applyDocument();

export const getLang = (): Lang => current;
export const getLocale = (): string => LOCALE[current];

export function setLang(l: Lang): void {
  if (l === current) return;
  current = l;
  try {
    window.localStorage.setItem(STORAGE_KEY, l);
  } catch {
    /* ignore */
  }
  // on a language page the address follows the choice, so a reload or a shared link keeps it
  if (pathLang(window.location.pathname)) {
    window.history.replaceState(window.history.state, '', (l === 'en' ? '/' : `/${l}/`) + window.location.search + window.location.hash);
  }
  applyDocument();
  listeners.forEach((fn) => fn());
}

/** Translate a key, substituting `{name}` placeholders. Falls back to English. */
export function t(key: Key, vars?: Record<string, string | number>): string {
  const s = DICTS[current][key] ?? en[key];
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Re-renders the calling component when the language changes. */
export function useI18n() {
  const lang = useSyncExternalStore(subscribe, getLang, getLang);
  return { lang, t, setLang };
}
