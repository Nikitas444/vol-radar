/**
 * Everything search engines and link previews read, generated at build time (see `seoPages` in
 * vite.config.ts): one home page per language, a guide page per language, sitemap.xml, robots.txt.
 *
 *   /            English (also x-default)      /guide/
 *   /ru/ …       the other twelve languages    /ru/guide/ …
 */
import { DICTS, HTML_LANG, isRtl, LANG_NAME, LANGS, LOCALE, type Key, type Lang } from '../src/i18n';
import qrcode from 'qrcode-generator';
import { QUANTUM, QUANTUM_CHECKED, quantumEta, type QuantumInfo } from '../src/lib/quantum';
import { GUIDE } from './copy';
import { QUANTUM_COPY } from './quantum-copy';
import { TOKEN_COLOR, walletsByToken } from './support';

export const SITE_URL = 'https://vol-radar.vercel.app';
export const DEFAULT_LANG: Lang = 'en';

const OG_IMAGE = `${SITE_URL}/og.jpg`;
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

/** each kind but home is also its folder in the address */
export type PageKind = 'home' | 'guide' | 'quantum-resistant-coins' | 'support';

/** pages for search engines, with the day their text last changed: move it together with the text, search engines stop trusting a date that moves on its own */
export const INDEXED: { kind: PageKind; changed: string }[] = [
  { kind: 'home', changed: '2026-12-25' },
  { kind: 'guide', changed: '2026-12-25' },
  { kind: 'quantum-resistant-coins', changed: QUANTUM_CHECKED },
];

/** site-relative path of a page, always with a trailing slash */
export function pagePath(kind: PageKind, lang: Lang): string {
  const prefix = lang === DEFAULT_LANG ? '/' : `/${lang}/`;
  return kind === 'home' ? prefix : `${prefix}${kind}/`;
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
    `<meta property="og:image:type" content="image/jpeg" />`,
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

/** article, its questions and the way to it: the same for the guide and the quantum page */
function articleSchema(kind: PageKind, lang: Lang, h1: string, description: string, faq: { q: string; a: string }[]): unknown {
  const url = pageUrl(kind, lang);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: h1,
        description,
        inLanguage: HTML_LANG[lang],
        image: OG_IMAGE,
        dateModified: INDEXED.find((x) => x.kind === kind)?.changed,
        mainEntityOfPage: url,
        author: { '@type': 'Organization', name: 'Vol Radar', url: `${SITE_URL}/` },
        publisher: { '@type': 'Organization', name: 'Vol Radar', url: `${SITE_URL}/`, logo: { '@type': 'ImageObject', url: `${SITE_URL}/pwa-512.png` } },
        isPartOf: { '@id': WEBSITE_ID },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        inLanguage: HTML_LANG[lang],
        mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Vol Radar', item: pageUrl('home', lang) },
          { '@type': 'ListItem', position: 2, name: h1, item: url },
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
        <p><a href="${pagePath('guide', lang)}">${esc(d['guide.link'])}</a> · <a href="${pagePath('quantum-resistant-coins', lang)}">${esc(d['quantum.page'])}</a></p>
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

/** frame of a plain text page: head, brand, languages, footer */
function articlePage(o: { kind: PageKind; lang: Lang; title: string; description: string; h1: string; faq: { q: string; a: string }[]; body: string; css?: string }): string {
  const { kind, lang } = o;
  return `<!doctype html>
<html ${htmlAttrs(lang)}>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#111111" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <title>${esc(o.title)}</title>
    <meta name="description" content="${esc(o.description)}" />
    ${socialTags(kind, lang, o.title, o.description)}
    ${jsonLd(articleSchema(kind, lang, o.h1, o.description, o.faq))}
    <style>${GUIDE_CSS}${o.css ?? ''}</style>
  </head>
  <body>
    <div class="wrap">
      <header>
        <a class="brand" href="${pagePath('home', lang)}"><img src="/favicon.svg" alt="" width="28" height="28" /><span>VOL<b>·</b>RADAR</span></a>
        <nav class="langs" aria-label="${esc(DICTS[lang]['lang.label'])}">${langNav(kind, lang)}</nav>
      </header>
      <main>
        <article>
          <h1>${esc(o.h1)}</h1>
${o.body}
        </article>
      </main>
      <footer>${esc(GUIDE[lang].disclaimer)}</footer>
    </div>
  </body>
</html>
`;
}

const faqHtml = (lang: Lang, faq: { q: string; a: string }[]): string => `          <section>
            <h2>${esc(GUIDE[lang].faqTitle)}</h2>
${faq.map((q) => `            <h3>${esc(q.q)}</h3>\n            <p>${esc(q.a)}</p>`).join('\n')}
          </section>`;

export function renderGuide(lang: Lang): string {
  const g = GUIDE[lang];
  const f = (s: string) => esc(fill(s, lang));
  const home = pagePath('home', lang);
  const faq = g.faq.map((x) => ({ q: fill(x.q, lang), a: fill(x.a, lang) }));
  const body = `          <p class="lead">${f(g.lead)}</p>
          <p><a class="cta" href="${home}">${esc(g.cta)}</a></p>
          <figure><img src="/og.jpg" width="1200" height="630" alt="${esc(DICTS[lang]['app.title'])}" /></figure>
${g.sections.map((s) => `          <section>\n            <h2>${f(s.h)}</h2>\n${s.p.map((x) => `            <p>${f(x)}</p>`).join('\n')}\n          </section>`).join('\n')}
          <p><a href="${pagePath('quantum-resistant-coins', lang)}">${esc(DICTS[lang]['quantum.page'])}</a></p>
${faqHtml(lang, faq)}
          <p><a class="cta" href="${home}">${esc(g.cta)}</a></p>`;
  return articlePage({ kind: 'guide', lang, title: g.title, description: g.description, h1: g.h1, faq, body });
}

// ---------------------------------------------------------------------------
// quantum-resistant coins: the list of src/lib/quantum.ts in words, for people who search for it

const TABLE_CSS =
  '.scroll{overflow-x:auto;margin:0 0 14px}table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.4}' +
  'th,td{padding:10px 12px 10px 0;padding-inline:0 12px;text-align:start;border-bottom:1px solid rgba(255,255,255,.08);vertical-align:top}' +
  'thead th{color:#94a3b8;font-size:13px;font-weight:600}tbody th{color:#fff;font-weight:700}tbody th span{display:block;color:#94a3b8;font-size:13px;font-weight:400}' +
  '.checked{color:#94a3b8;font-size:14px}@media (max-width:480px){table{font-size:14px}th,td{padding-inline-end:8px}}';

/** «17 December 2026», or «July 2026» when only the month is known */
export function longDate(iso: string, lang: Lang): string {
  const day = iso.length > 7;
  return new Date(day ? iso : `${iso}-01`).toLocaleDateString(LOCALE[lang], { year: 'numeric', month: 'long', day: day ? 'numeric' : undefined, timeZone: 'UTC' });
}

export function renderQuantum(lang: Lang, now = Date.now()): string {
  const d = DICTS[lang];
  const c = QUANTUM_COPY[lang];
  const coins = Object.values(QUANTUM);
  const live = coins.filter((q) => q.stage === 'live');
  const f = (s: string) => fill(s.replace('{{live}}', live.map((q) => `${q.name === q.symbol ? '' : `${q.name} `}${q.name === q.symbol ? q.symbol : `(${q.symbol})`}`).join(lang === 'zh' || lang === 'ja' ? '、' : lang === 'ar' ? '، ' : ', ')), lang);
  const faq = c.faq.map((x) => ({ q: f(x.q), a: f(x.a) }));
  const table = (list: QuantumInfo[], last: string, cell: (q: QuantumInfo) => string) => `            <div class="scroll"><table>
              <thead><tr><th scope="col">${esc(d['table.coin'])}</th><th scope="col">${esc(c.signature)}</th><th scope="col">${esc(last)}</th><th scope="col">${esc(d['quantum.source'])}</th></tr></thead>
              <tbody>
${list
  .map(
    (q) =>
      `                <tr><th scope="row"><bdi>${esc(q.name)}</bdi>${q.name === q.symbol ? '' : `<span>${q.symbol}</span>`}</th><td><bdi>${esc(q.scheme)}</bdi></td><td>${esc(cell(q))}</td><td><a href="${esc(q.source)}" rel="noopener"><bdi>${esc(new URL(q.source).hostname.replace(/^www\./, ''))}</bdi></a></td></tr>`,
  )
  .join('\n')}
              </tbody>
            </table></div>`;
  const section = (h: string, inner: string) => `          <section>\n            <h2>${esc(h)}</h2>\n${inner}\n          </section>`;
  const paras = (p: string[]) => p.map((x) => `            <p>${esc(f(x))}</p>`).join('\n');
  const cta = `          <p><a class="cta" href="${pagePath('home', lang)}?preset=quantum">${esc(c.cta)}</a></p>`;
  const body = `          <p class="lead">${esc(c.lead)}</p>
          <p class="checked">${esc(d['quantum.checked'].replace('{d}', longDate(QUANTUM_CHECKED, lang)))}</p>
${cta}
${section(d['quantum.live'], `            <p>${esc(d['quantum.live.hint'].replace(/^./u, (x) => x.toLocaleUpperCase(HTML_LANG[lang])))}</p>\n${table(live, c.since, (q) => (q.since ? longDate(q.since, lang) : '—') + (q.native ? ` · ${d['quantum.native']}` : ''))}`)}
${section(d['quantum.testing'], `            <p>${esc(d['quantum.testing.hint'].replace(/^./u, (x) => x.toLocaleUpperCase(HTML_LANG[lang])))}</p>\n${table(coins.filter((q) => q.stage === 'testing'), c.plan, (q) => quantumEta(q, now) ?? '—')}`)}
${section(c.why.h, paras(c.why.p))}
${section(c.limits.h, paras(c.limits.p))}
${faqHtml(lang, faq)}
${cta}
          <p><a href="${pagePath('guide', lang)}">${esc(d['guide.link'])}</a></p>`;
  return articlePage({ kind: 'quantum-resistant-coins', lang, title: c.title, description: c.description, h1: c.h1, faq, body, css: TABLE_CSS });
}

// ---------------------------------------------------------------------------
// support page: donation addresses with a copy button and a QR code, built without client libraries

/** QR code as an inline SVG path, dark modules on white (inverted codes trip up some wallet scanners) */
export function qrSvg(text: string, label: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const quiet = 2;
  // one rectangle per horizontal run of dark modules: a third of the markup of one per module
  let d = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!qr.isDark(y, x)) continue;
      let len = 1;
      while (x + len < n && qr.isDark(y, x + len)) len++;
      d += `M${x + quiet} ${y + quiet}h${len}v1h-${len}z`;
      x += len;
    }
  }
  const size = n + quiet * 2;
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
}

/** language dropdown that looks like the app's one; a <details>, so it opens without JavaScript */
function langMenu(kind: PageKind, lang: Lang): string {
  const items = LANGS.map((l) => {
    const inner = `<b>${l}</b><span lang="${HTML_LANG[l]}" dir="${isRtl(l) ? 'rtl' : 'ltr'}">${esc(LANG_NAME[l])}</span>`;
    return l === lang
      ? `<a class="on" aria-current="page" href="${pagePath(kind, l)}">${inner}</a>`
      : `<a href="${pagePath(kind, l)}" hreflang="${HTML_LANG[l]}">${inner}</a>`;
  }).join('');
  const label = `${DICTS[lang]['lang.label']}: ${LANG_NAME[lang]}`;
  return `<details class="lang"><summary aria-label="${esc(label)}" title="${esc(DICTS[lang]['lang.label'])}">${lang}</summary><nav aria-label="${esc(DICTS[lang]['lang.label'])}">${items}</nav></details>`;
}

const LANG_MENU_CSS =
  '.lang{position:relative}.lang summary{list-style:none;display:inline-flex;align-items:center;justify-content:center;height:38px;min-width:40px;padding:0 10px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#cbd5e1;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;cursor:pointer;user-select:none}' +
  '.lang summary::-webkit-details-marker{display:none}.lang summary:hover{background:rgba(255,255,255,.08);color:#fff}.lang[open] summary{background:#4dab73;border-color:#4dab73;color:#101010}' +
  '.lang nav{position:absolute;z-index:5;top:44px;inset-inline-end:0;width:13.5rem;max-height:70vh;overflow:auto;padding:6px;border-radius:14px;background:#1c1c1c;border:1px solid rgba(255,255,255,.1);box-shadow:0 16px 40px rgba(0,0,0,.5)}' +
  '.lang nav a{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:9px;color:#e2e8f0;text-decoration:none;font-size:14px}.lang nav a:hover{background:rgba(255,255,255,.06)}' +
  '.lang nav b{width:22px;font-size:11px;text-transform:uppercase;color:#64748b}.lang nav a.on{background:rgba(77,171,115,.14);color:#fff}.lang nav a.on b{color:#4dab73}';

/**
 * Layout of a coin's network chips. Rows are always full, no stray last chip: up to four chips share one row;
 * more are split into two rows on a phone, the shorter one first with wider chips (5 → 2 + 3, 7 → 3 + 4).
 * On a computer they stand in one row.
 */
function netRowCss(t: number, n: number): string {
  const row = `.nt${t}`;
  if (n <= 4) {
    return (
      `${row}{grid-template-columns:repeat(${n},1fr)}${row} label{grid-column:auto}` +
      `@media (min-width:561px){${row}{grid-template-columns:repeat(${n},max-content)}${row} label{padding:0 14px}}`
    );
  }
  const first = Math.floor(n / 2);
  return (
    `${row} label{grid-column:span ${12 / (n - first)}}${row} label:nth-child(-n+${first}){grid-column:span ${12 / first}}` +
    `@media (min-width:561px){${row}{grid-template-columns:repeat(${n},auto)}${row} label,${row} label:nth-child(-n+${first}){grid-column:auto}}`
  );
}

const SUPPORT_CSS =
  GUIDE_CSS +
  LANG_MENU_CSS +
  // order on the page: why (a line of humour, a line of reason), then one panel that reads top to bottom —
  // coin, network, address, copy. The page title is a small label: the joke is the headline.
  '.wrap{max-width:38rem}h1{font-size:12.5px;line-height:1.2;letter-spacing:.12em;text-transform:uppercase;color:#6fd49a;font-weight:700;margin:0 0 10px}' +
  '.joke{font-size:clamp(22px,4.4vw,29px);line-height:1.25;color:#fff;font-weight:800;margin:0 0 10px;text-wrap:balance}.why{color:#94a3b8;font-size:15.5px;margin:0 0 22px}' +
  '.pay{padding:14px;border-radius:20px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08)}' +
  // coin, then network: radio buttons, so the switch works from the keyboard and without JavaScript
  '.pay input[type=radio]{position:absolute;opacity:0;pointer-events:none}.pay label{cursor:pointer;user-select:none;white-space:nowrap}' +
  // coins: one segmented control of equal parts, never wraps
  `.toks{display:grid;grid-template-columns:repeat(${walletsByToken().length},1fr);gap:4px;padding:4px;border-radius:14px;background:rgba(0,0,0,.35)}` +
  '.toks label{display:flex;align-items:center;justify-content:center;gap:7px;height:42px;border-radius:10px;color:#94a3b8;font-weight:700;font-size:15px}' +
  '.toks label:hover{color:#fff}.toks i{width:9px;height:9px;border-radius:50%;flex:none}' +
  // networks: a 12-column grid, split into full rows per coin by netRowCss
  '.nets{display:none;grid-template-columns:repeat(12,1fr);gap:6px;margin-top:10px}' +
  '.nets label{grid-column:span 3;display:flex;align-items:center;justify-content:center;height:36px;padding:0 4px;border-radius:10px;border:1px solid rgba(255,255,255,.1);color:#cbd5e1;font-weight:600;font-size:13px}' +
  '.nets label:hover{border-color:rgba(255,255,255,.25)}' +
  '.card{display:none;gap:18px;align-items:center;margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.07)}' +
  walletsByToken()
    .map(({ wallets }, t) => {
      const on = (id: string, row: string) =>
        `#${id}:checked~${row} label[for=${id}]{${row === '.toks' ? 'background:rgba(255,255,255,.1);color:#fff' : 'border-color:#4dab73;background:rgba(77,171,115,.14);color:#fff'}}` +
        `#${id}:focus-visible~${row} label[for=${id}]{outline:2px solid #6fd49a;outline-offset:2px}`;
      if (wallets.length === 1) return on(`tok${t}`, '.toks') + `#tok${t}:checked~.k${t}_0{display:flex}`;
      return (
        on(`tok${t}`, '.toks') +
        `#tok${t}:checked~.nt${t}{display:grid}` +
        netRowCss(t, wallets.length) +
        wallets.map((_, n) => on(`net${t}_${n}`, `.nt${t}`) + `#tok${t}:checked~#net${t}_${n}:checked~.k${t}_${n}{display:flex}`).join('')
      );
    })
    .join('') +
  '.qr{order:2;flex:none;width:150px;height:150px;border-radius:10px}.info{min-width:0;flex:1;display:flex;flex-direction:column;gap:10px}' +
  '.net{font-weight:700;color:#fff;font-size:15px;line-height:1.3}.net span{color:#94a3b8;font-weight:600}' +
  // addresses are always left to right, also on the Arabic page
  'code{direction:ltr;unicode-bidi:isolate;text-align:start;display:block;padding:11px 12px;border-radius:11px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.07);font:500 14px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#e2e8f0;word-break:break-all}' +
  '.btns{display:flex;flex-wrap:wrap;gap:8px}' +
  '.copy,.qrbtn{display:inline-flex;align-items:center;justify-content:center;height:46px;padding:0 22px;border-radius:12px;font:700 15px system-ui,sans-serif;cursor:pointer}' +
  '.copy{border:0;background:#4dab73;color:#101010;min-width:11rem}.copy:hover{background:#5fc088}' +
  '.qrbtn{display:none;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e2e8f0}' +
  '.note{color:#7c8a9e;font-size:12.5px;line-height:1.5;margin:12px 2px 0}.thanks{color:#6fd49a;font-weight:700;margin:12px 2px 0}' +
  // back to the radar, top corner at the start of the line; the arrow turns around on right-to-left pages
  'header{flex-wrap:nowrap}.brand{margin-inline-end:auto}.backbtn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:38px;height:38px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#cbd5e1}.backbtn:hover{background:rgba(255,255,255,.08);color:#fff}[dir=rtl] .backbtn svg{transform:scaleX(-1)}' +
  '@media (min-width:561px){.nets label{font-size:13.5px}}' +
  '@media (min-width:561px) and (min-height:720px){main{margin-top:5vh}}' +
  // phones: a code on the same screen cannot be scanned — it waits behind a button, and opens under it
  '@media (max-width:560px){.card{flex-direction:column;align-items:stretch;gap:14px}.qr{display:none;align-self:center;width:210px;height:210px}.card.showqr .qr{display:block}' +
  '.qrbtn{display:inline-flex}.card.showqr .qrbtn{display:none}.copy{flex:1;min-width:0}.qrbtn{padding:0 16px}.toks label{gap:5px;font-size:13.5px}.toks i{width:7px;height:7px}}' +
  // the narrowest phones: network names a touch smaller, so none is cut
  '@media (max-width:360px){.wrap{padding-inline:14px}.pay{padding:10px}.nets{gap:4px}.nets label{font-size:12px;padding:0 2px}}' +
  // more than five coins do not fit one row of a phone: two full rows, the shorter one first (7 → 3 + 4)
  (() => {
    const n = walletsByToken().length;
    if (n <= 5) return '';
    const first = Math.floor(n / 2);
    return (
      `@media (max-width:560px){.toks{grid-template-columns:repeat(12,1fr)}.toks label{grid-column:span ${12 / (n - first)};height:38px;font-size:14.5px}` +
      `.toks label:nth-child(-n+${first}){grid-column:span ${12 / first}}.toks i{width:9px;height:9px}}`
    );
  })();

/** copy (falls back to selecting the address where the clipboard API is missing), thanks, QR on phones */
const SUPPORT_JS =
  `document.addEventListener('click',function(e){var m=document.querySelector('.lang');if(m.open&&!m.contains(e.target))m.open=false;var q=e.target.closest('.qrbtn');if(q){q.closest('.card').classList.add('showqr');return}` +
  `var b=e.target.closest('[data-copy]');if(!b)return;var a=b.getAttribute('data-copy'),l=b.getAttribute('data-label');` +
  `function ok(){b.textContent=b.getAttribute('data-done');document.querySelector('.thanks').hidden=false;setTimeout(function(){b.textContent=l},1800)}` +
  `function sel(){var c=b.closest('.card').querySelector('code'),r=document.createRange();r.selectNodeContents(c);var s=getSelection();s.removeAllRanges();s.addRange(r)}` +
  `if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(a).then(ok,sel);else sel()});`;

export function renderSupport(lang: Lang): string {
  const d = DICTS[lang];
  const home = pagePath('home', lang);
  const title = `${d['support.title']} — Vol Radar`;
  const groups = walletsByToken();
  const radio = (name: string, id: string, checked: boolean) => `<input type="radio" name="${name}" id="${id}"${checked ? ' checked' : ''} />`;
  // every radio stands before the rows and cards it switches: the CSS above relies on that order
  const radios =
    groups.map((_, t) => radio('tok', `tok${t}`, t === 0)).join('') +
    groups.map(({ wallets }, t) => (wallets.length > 1 ? wallets.map((_, n) => radio(`net${t}`, `net${t}_${n}`, n === 0)).join('') : '')).join('');
  const tokens = groups.map(({ token }, t) => `<label for="tok${t}"><i style="background:${TOKEN_COLOR[token]}"></i>${token}</label>`).join('');
  const networks = groups
    .map(({ wallets }, t) =>
      wallets.length > 1
        ? `<div class="nets nt${t}">${wallets.map((w, n) => `<label for="net${t}_${n}">${esc(w.network)}</label>`).join('')}</div>`
        : '',
    )
    .join('');
  const cards = groups
    .flatMap(({ wallets }, t) =>
      wallets.map(
        (w, n) => `<section class="card k${t}_${n}">
            ${qrSvg(w.address, `QR · ${w.token} ${w.network}`)}
            <div class="info">
              <div class="net">${w.token} <span>${esc(w.network)}</span></div>
              <code>${esc(w.address)}</code>
              <div class="btns">
                <button type="button" class="copy" data-copy="${esc(w.address)}" data-label="${esc(d['share.copy'])}" data-done="${esc(d['support.copied'])} ✓">${esc(d['share.copy'])}</button>
                <button type="button" class="qrbtn">${esc(d['support.showQr'])}</button>
              </div>
            </div>
          </section>`,
      ),
    )
    .join('\n          ');
  return `<!doctype html>
<html ${htmlAttrs(lang)}>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#111111" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <title>${esc(title)}</title>
    <!-- a page of wallet addresses is no search result: kept out of the index and the sitemap -->
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="${pageUrl('support', lang)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Vol Radar" />
    <meta property="og:url" content="${pageUrl('support', lang)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(d['support.joke'])}" />
    <meta property="og:image" content="${OG_IMAGE}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <style>${SUPPORT_CSS}</style>
  </head>
  <body>
    <div class="wrap">
      <header>
        <a class="backbtn" href="${home}" aria-label="${esc(GUIDE[lang].cta)}" title="${esc(GUIDE[lang].cta)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>
        <a class="brand" href="${home}"><img src="/favicon.svg" alt="" width="28" height="28" /><span>VOL<b>·</b>RADAR</span></a>
        ${langMenu('support', lang)}
      </header>
      <main>
        <h1>${esc(d['support.title'])}</h1>
        <p class="joke">${esc(d['support.joke'])}</p>
        <p class="why">${esc(d['support.why'])}</p>
        <div class="pay">
          ${radios}
          <div class="toks">${tokens}</div>
          ${networks}
          ${cards}
          <p class="thanks" role="status" hidden>${esc(d['support.thanks'])}</p>
          <p class="note">${esc(d['support.note'])}</p>
        </div>
      </main>
    </div>
    <script>${SUPPORT_JS}</script>
  </body>
</html>
`;
}

// ---------------------------------------------------------------------------
// sitemap.xml and robots.txt

export function renderSitemap(): string {
  const urls = INDEXED.flatMap(({ kind, changed }) =>
    LANGS.map(
      (lang) =>
        `  <url>\n    <loc>${pageUrl(kind, lang)}</loc>\n    <lastmod>${changed}</lastmod>\n` +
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
export function buildSeoFiles(indexHtml: string, manifest?: WebManifest): Record<string, string> {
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
    files[`${dir}quantum-resistant-coins/index.html`] = renderQuantum(lang);
    files[`${dir}support/index.html`] = renderSupport(lang);
  }
  files['sitemap.xml'] = renderSitemap();
  files['robots.txt'] = renderRobots();
  return files;
}
