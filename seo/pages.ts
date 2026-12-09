/**
 * Everything search engines and link previews read, generated at build time (see `seoPages` in
 * vite.config.ts): one home page per language, a guide page per language, sitemap.xml, robots.txt.
 *
 *   /            English (also x-default)      /guide/
 *   /ru/ …       the other twelve languages    /ru/guide/ …
 */
import { DICTS, HTML_LANG, isRtl, LANG_NAME, LANGS, type Key, type Lang } from '../src/i18n';
import { GUIDE } from './copy';

export const SITE_URL = 'https://vol-radar.vercel.app';
export const DEFAULT_LANG: Lang = 'en';

const OG_IMAGE = `${SITE_URL}/og.png`;
const OG_LOCALE: Record<Lang, string> = {
  en: 'en_US',
  es: 'es_ES',
  pt: 'pt_BR',
  fr: 'fr_FR',
  de: 'de_DE',
  ru: 'ru_RU',
  hi: 'hi_IN',
  tr: 'tr_TR',
  zh: 'zh_CN',
  id: 'id_ID',
  ja: 'ja_JP',
  ko: 'ko_KR',
  ar: 'ar_AR',
};

/** `lang="…"` plus `dir="rtl"` for Arabic */
const htmlAttrs = (lang: Lang): string => `lang="${HTML_LANG[lang]}"${isRtl(lang) ? ' dir="rtl"' : ''}`;

export type PageKind = 'home' | 'guide';

/** site-relative path of a page, always with a trailing slash */
export function pagePath(kind: PageKind, lang: Lang): string {
  const prefix = lang === DEFAULT_LANG ? '/' : `/${lang}/`;
  return kind === 'home' ? prefix : `${prefix}guide/`;
}

export const pageUrl = (kind: PageKind, lang: Lang): string => SITE_URL + pagePath(kind, lang);

/** language of a request path: `/ru/…` → ru, anything else → English */
export function langFromPath(pathname: string): Lang {
  const seg = pathname.split('/')[1]?.toLowerCase();
  return (LANGS as readonly string[]).includes(seg) && seg !== DEFAULT_LANG ? (seg as Lang) : DEFAULT_LANG;
}

export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSON-LD must not be able to close its own <script> */
const jsonLd = (data: unknown): string =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** `{{preset.hot}}` → the interface translation, so the guide names things as the app does */
export function fill(text: string, lang: Lang): string {
  return text.replace(/\{\{([\w.]+)\}\}/g, (m, key: string) => DICTS[lang][key as Key] ?? m);
}

/** rel=alternate cluster: every language plus x-default; identical on each page of the cluster */
function alternates(kind: PageKind): string {
  return [
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${HTML_LANG[l]}" href="${pageUrl(kind, l)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${pageUrl(kind, DEFAULT_LANG)}" />`,
  ].join('\n    ');
}

function socialTags(kind: PageKind, lang: Lang, title: string, description: string): string {
  return [
    `<link rel="canonical" href="${pageUrl(kind, lang)}" />`,
    alternates(kind),
    `<meta property="og:type" content="${kind === 'home' ? 'website' : 'article'}" />`,
    `<meta property="og:site_name" content="VOL·RADAR" />`,
    `<meta property="og:url" content="${pageUrl(kind, lang)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(DICTS[lang]['app.title'])}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`,
    ...LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />`),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
  ].join('\n    ');
}

const WEBSITE_ID = `${SITE_URL}/#website`;

function homeSchema(lang: Lang): unknown {
  const d = DICTS[lang];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': WEBSITE_ID, url: `${SITE_URL}/`, name: 'Vol Radar', alternateName: 'VOL·RADAR', inLanguage: LANGS.map((l) => HTML_LANG[l]) },
      {
        '@type': 'WebApplication',
        '@id': `${pageUrl('home', lang)}#app`,
        name: 'Vol Radar',
        url: pageUrl('home', lang),
        description: d['app.description'],
        inLanguage: HTML_LANG[lang],
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript and HTML5 Canvas',
        image: OG_IMAGE,
        screenshot: OG_IMAGE,
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: [d['view.physics.hint'], d['view.quadrant.hint'], d['view.table.hint'], d['preset.hot'], d['preset.watchlist']],
        isPartOf: { '@id': WEBSITE_ID },
      },
    ],
  };
}

function guideSchema(lang: Lang): unknown {
  const g = GUIDE[lang];
  const url = pageUrl('guide', lang);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: g.h1,
        description: g.description,
        inLanguage: HTML_LANG[lang],
        image: OG_IMAGE,
        mainEntityOfPage: url,
        author: { '@type': 'Organization', name: 'Vol Radar', url: `${SITE_URL}/` },
        publisher: { '@type': 'Organization', name: 'Vol Radar', url: `${SITE_URL}/`, logo: { '@type': 'ImageObject', url: `${SITE_URL}/pwa-512.png` } },
        isPartOf: { '@id': WEBSITE_ID },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: HTML_LANG[lang],
        mainEntity: g.faq.map((f) => ({
          '@type': 'Question',
          name: fill(f.q, lang),
          acceptedAnswer: { '@type': 'Answer', text: fill(f.a, lang) },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Vol Radar', item: pageUrl('home', lang) },
          { '@type': 'ListItem', position: 2, name: g.h1, item: url },
        ],
      },
    ],
  };
}

/** links to the same page in the other languages */
function langNav(kind: PageKind, lang: Lang): string {
  return LANGS.map((l) =>
    l === lang
      ? `<span aria-current="page">${LANG_NAME[l]}</span>`
      : `<a href="${pagePath(kind, l)}" hreflang="${HTML_LANG[l]}" lang="${HTML_LANG[l]}">${LANG_NAME[l]}</a>`,
  ).join(' ');
}

// ---------------------------------------------------------------------------
// home page: the built index.html with its head block and static shell swapped per language

const HEAD_BLOCK = /<!-- seo:head -->[\s\S]*?<!-- \/seo:head -->/;
const SHELL_BLOCK = /<!-- seo:shell -->[\s\S]*?<!-- \/seo:shell -->/;

/**
 * What a visitor sees before the app starts and what a crawler without JavaScript reads:
 * the product in words, a link to the guide and to the other languages. React replaces it on mount.
 */
function homeShell(lang: Lang): string {
  const d = DICTS[lang];
  return `<main class="seo-shell">
        <p class="seo-brand">VOL<b>·</b>RADAR</p>
        <h1>${esc(d['app.title'])}</h1>
        <p>${esc(d['app.description'])}</p>
        <p><a href="${pagePath('guide', lang)}">${esc(GUIDE[lang].guideLink)}</a></p>
        <nav aria-label="${esc(d['lang.label'])}">${langNav('home', lang)}</nav>
      </main>`;
}

const SHELL_CSS =
  '.seo-shell{box-sizing:border-box;min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;' +
  'text-align:center;font:400 14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#64748b}' +
  '.seo-shell p,.seo-shell h1{margin:0;max-width:34rem}.seo-shell h1{font-size:18px;line-height:1.3;font-weight:700;color:#e2e8f0}' +
  '.seo-brand{font-size:15px;font-weight:800;letter-spacing:.05em;color:#fff}.seo-brand b{color:#4dab73}' +
  '.seo-shell a{color:#6fd49a;text-decoration:none}.seo-shell nav{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;font-size:12px}' +
  '.seo-shell nav a{color:#64748b}' +
  // the app normally starts within a moment: the shell fades in only when loading drags on (or there is no JavaScript),
  // so it never flashes in front of visitors
  '@keyframes seo-in{from{opacity:0}}.seo-shell{animation:seo-in .3s 1.5s backwards}';

export function renderHome(template: string, lang: Lang): string {
  const d = DICTS[lang];
  const head = [
    '<!-- seo:head -->',
    `<title>${esc(d['app.title'])}</title>`,
    `<meta name="description" content="${esc(d['app.description'])}" />`,
    socialTags('home', lang, d['app.title'], d['app.description']),
    jsonLd(homeSchema(lang)),
    `<style>${SHELL_CSS}</style>`,
    '<!-- /seo:head -->',
  ].join('\n    ');
  if (!HEAD_BLOCK.test(template) || !SHELL_BLOCK.test(template)) throw new Error('index.html lost its seo:head / seo:shell markers');
  return template
    .replace(/<html lang="[^"]*"/, `<html ${htmlAttrs(lang)}`)
    .replace(HEAD_BLOCK, () => head)
    .replace(SHELL_BLOCK, () => `<!-- seo:shell -->${homeShell(lang)}<!-- /seo:shell -->`);
}

// ---------------------------------------------------------------------------
// guide page: plain static HTML, no JavaScript

const GUIDE_CSS =
  ':root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#111;color:#cbd5e1;font:400 16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
  'a{color:#6fd49a}.wrap{max-width:46rem;margin:0 auto;padding:20px 20px 56px}' +
  'header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:28px}' +
  '.brand{display:inline-flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.05em;color:#fff;text-decoration:none}.brand b{color:#4dab73}.brand img{border-radius:8px}' +
  'nav.langs{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px}nav.langs a{color:#94a3b8;text-decoration:none}nav.langs span{color:#fff}' +
  'h1{font-size:clamp(26px,5vw,36px);line-height:1.2;color:#fff;margin:0 0 16px}h2{font-size:22px;line-height:1.3;color:#fff;margin:40px 0 10px}' +
  'h3{font-size:17px;color:#e2e8f0;margin:22px 0 6px}p{margin:0 0 14px}.lead{font-size:18px;color:#e2e8f0}' +
  '.cta{display:inline-block;margin:10px 0 4px;padding:12px 22px;border-radius:12px;background:#4dab73;color:#101010;font-weight:700;text-decoration:none}' +
  'figure{margin:28px 0}figure img{display:block;width:100%;height:auto;border-radius:14px;border:1px solid rgba(255,255,255,.08)}' +
  'footer{margin-top:44px;padding-top:18px;border-top:1px solid rgba(255,255,255,.08);font-size:13px;color:#64748b}';

export function renderGuide(lang: Lang): string {
  const g = GUIDE[lang];
  const f = (s: string) => esc(fill(s, lang));
  const home = pagePath('home', lang);
  return `<!doctype html>
<html ${htmlAttrs(lang)}>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#111111" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <title>${esc(g.title)}</title>
    <meta name="description" content="${esc(g.description)}" />
    ${socialTags('guide', lang, g.title, g.description)}
    ${jsonLd(guideSchema(lang))}
    <style>${GUIDE_CSS}</style>
  </head>
  <body>
    <div class="wrap">
      <header>
        <a class="brand" href="${home}"><img src="/favicon.svg" alt="" width="28" height="28" /><span>VOL<b>·</b>RADAR</span></a>
        <nav class="langs" aria-label="${esc(DICTS[lang]['lang.label'])}">${langNav('guide', lang)}</nav>
      </header>
      <main>
        <article>
          <h1>${esc(g.h1)}</h1>
          <p class="lead">${f(g.lead)}</p>
          <p><a class="cta" href="${home}">${esc(g.cta)}</a></p>
          <figure><img src="/og.png" width="1200" height="630" alt="${esc(DICTS[lang]['app.title'])}" /></figure>
${g.sections.map((s) => `          <section>\n            <h2>${f(s.h)}</h2>\n${s.p.map((p) => `            <p>${f(p)}</p>`).join('\n')}\n          </section>`).join('\n')}
          <section>
            <h2>${esc(g.faqTitle)}</h2>
${g.faq.map((q) => `            <h3>${f(q.q)}</h3>\n            <p>${f(q.a)}</p>`).join('\n')}
          </section>
          <p><a class="cta" href="${home}">${esc(g.cta)}</a></p>
        </article>
      </main>
      <footer>${esc(g.disclaimer)}</footer>
    </div>
  </body>
</html>
`;
}

// ---------------------------------------------------------------------------
// sitemap.xml and robots.txt

export function renderSitemap(lastmod: string): string {
  const kinds: PageKind[] = ['home', 'guide'];
  const urls = kinds.flatMap((kind) =>
    LANGS.map(
      (lang) =>
        `  <url>\n    <loc>${pageUrl(kind, lang)}</loc>\n    <lastmod>${lastmod}</lastmod>\n` +
        LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${HTML_LANG[l]}" href="${pageUrl(kind, l)}" />\n`).join('') +
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(kind, DEFAULT_LANG)}" />\n  </url>`,
    ),
  );
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    urls.join('\n') +
    '\n</urlset>\n'
  );
}

/** /api/ answers with JSON and every crawl of it spends the upstream quota: keep robots out */
export function renderRobots(): string {
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
}

// ---------------------------------------------------------------------------
// web app manifest per language: the installed app and its shortcuts speak the page's language

export interface WebManifest {
  name: string;
  description: string;
  start_url: string;
  shortcuts: { name: string; url: string; icons?: unknown[] }[];
  [key: string]: unknown;
}

const MANIFEST_HREF = /(<link rel="manifest" href=")\/manifest\.webmanifest(")/;
export const manifestPath = (lang: Lang): string => (lang === DEFAULT_LANG ? 'manifest.webmanifest' : `manifest.${lang}.webmanifest`);

/** shortcuts are matched to the base manifest by their query: watchlist, matrix, table */
const SHORTCUT_KEY: [RegExp, Key][] = [
  [/preset=watchlist/, 'table.watch'],
  [/view=quadrant/, 'view.quadrant'],
  [/view=table/, 'view.table'],
];

export function localManifest(base: WebManifest, lang: Lang): WebManifest {
  const d = DICTS[lang];
  // `id` stays the same, so switching language never installs a second app
  const prefix = lang === DEFAULT_LANG ? '/' : `/${lang}/`;
  return {
    ...base,
    lang: HTML_LANG[lang],
    dir: isRtl(lang) ? 'rtl' : 'ltr',
    name: `VOL·RADAR — ${d['brand.tagline']}`,
    description: d['app.description'],
    start_url: base.start_url.replace(/^\//, prefix),
    shortcuts: base.shortcuts.map((sc) => {
      const key = SHORTCUT_KEY.find(([re]) => re.test(sc.url))?.[1];
      return { ...sc, name: key ? d[key] : sc.name, url: sc.url.replace(/^\//, prefix) };
    }),
  };
}

/** every generated file by its path inside dist (the English home page is index.html itself) */
export function buildSeoFiles(indexHtml: string, lastmod: string, manifest?: WebManifest): Record<string, string> {
  const files: Record<string, string> = {};
  for (const lang of LANGS) {
    const dir = lang === DEFAULT_LANG ? '' : `${lang}/`;
    let home = renderHome(indexHtml, lang);
    if (manifest && lang !== DEFAULT_LANG) {
      home = home.replace(MANIFEST_HREF, `$1/${manifestPath(lang)}$2`);
      files[manifestPath(lang)] = JSON.stringify(localManifest(manifest, lang));
    }
    files[`${dir}index.html`] = home;
    files[`${dir}guide/index.html`] = renderGuide(lang);
  }
  files['sitemap.xml'] = renderSitemap(lastmod);
  files['robots.txt'] = renderRobots();
  return files;
}
