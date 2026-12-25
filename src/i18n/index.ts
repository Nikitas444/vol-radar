import { useSyncExternalStore } from 'react';
import { en, type Dict, type Key } from './en';
import { es } from './es';
import { pt } from './pt';
import { fr } from './fr';
import { de } from './de';
import { ru } from './ru';
import { hi } from './hi';
import { tr } from './tr';
import { zh } from './zh';
import { id } from './id';
import { ja } from './ja';
import { ko } from './ko';
import { ar } from './ar';

export type { Key };

export const LANGS = ['en', 'es', 'pt', 'fr', 'de', 'ru', 'hi', 'tr', 'zh', 'id', 'ja', 'ko', 'ar'] as const;
export type Lang = (typeof LANGS)[number];

/** each language is named in itself, so a user can always find their own */
export const LANG_NAME: Record<Lang, string> = {
  en: 'English',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  de: 'Deutsch',
  ru: 'Русский',
  hi: 'हिन्दी',
  tr: 'Türkçe',
  zh: '简体中文',
  id: 'Bahasa Indonesia',
  ja: '日本語',
  ko: '한국어',
  ar: 'العربية',
};

/** written right to left: the page gets dir="rtl", canvases stay left to right (axes, numbers) */
export const RTL_LANGS: ReadonlySet<Lang> = new Set<Lang>(['ar']);
export const isRtl = (l: Lang = current): boolean => RTL_LANGS.has(l);

/**
 * BCP-47 tag for `<html lang>` and hreflang. Plain codes, except Chinese: the script tag makes
 * browsers pick a Simplified Chinese font for Han characters (they are shared with Japanese).
 */
export const HTML_LANG: Record<Lang, string> = Object.fromEntries(LANGS.map((l) => [l, l === 'zh' ? 'zh-Hans' : l])) as Record<Lang, string>;

/** BCP-47 locale used for numbers, dates and relative time */
export const LOCALE: Record<Lang, string> = {
  en: 'en-US',
  es: 'es-ES',
  pt: 'pt-BR',
  fr: 'fr-FR',
  de: 'de-DE',
  ru: 'ru-RU',
  hi: 'hi-IN',
  tr: 'tr-TR',
  zh: 'zh-CN',
  id: 'id-ID',
  ja: 'ja-JP',
  ko: 'ko-KR',
  // Western digits, as on crypto exchanges in Arabic: tickers and prices read the same everywhere;
  // the Gregorian calendar is pinned, older browsers default to the Hijri one for Saudi Arabia
  ar: 'ar-SA-u-ca-gregory-nu-latn',
};

export const DICTS: Record<Lang, Dict> = { en, es, pt, fr, de, ru, hi, tr, zh, id, ja, ko, ar };
const STORAGE_KEY = 'vol-radar:lang';

const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);

/**
 * Language pages for search engines: /es/ /ru/ /ja/ /ar/ … (English lives at /).
 * Returns the language such a path names, or null on / and on any other path.
 */
export function pathLang(pathname: string): Lang | null {
  const seg = pathname.split('/')[1]?.toLowerCase();
  return isLang(seg) && seg !== 'en' ? seg : null;
}

/** path of a page of the site in a language: sitePath('ru', 'support') → /ru/support/ */
export const sitePath = (l: Lang, page = ''): string => (l === 'en' ? '/' : `/${l}/`) + (page ? `${page}/` : '');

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
  document.documentElement.lang = HTML_LANG[current];
  document.documentElement.dir = isRtl() ? 'rtl' : 'ltr';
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
    window.history.replaceState(window.history.state, '', sitePath(l) + window.location.search + window.location.hash);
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
