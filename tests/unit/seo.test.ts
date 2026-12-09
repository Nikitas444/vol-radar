import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DICTS, HTML_LANG, LANGS, pathLang } from '../../src/i18n';
import { GUIDE } from '../../seo/copy';
import {
  buildSeoFiles,
  fill,
  langFromPath,
  localManifest,
  pagePath,
  pageUrl,
  renderGuide,
  renderHome,
  renderRobots,
  renderSitemap,
  SITE_URL,
  type WebManifest,
} from '../../seo/pages';

const template = readFileSync('index.html', 'utf8');
const hreflangs = (html: string) => [...html.matchAll(/<link rel="alternate" hreflang="([\w-]+)" href="([^"]+)"/g)].map((m) => `${m[1]} ${m[2]}`);
const canonical = (html: string) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const schemas = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));

describe('language paths', () => {
  it('English lives at the root, other languages under their code', () => {
    expect(pagePath('home', 'en')).toBe('/');
    expect(pagePath('home', 'ru')).toBe('/ru/');
    expect(pagePath('guide', 'en')).toBe('/guide/');
    expect(pagePath('guide', 'de')).toBe('/de/guide/');
  });

  it('the app and the build read a path the same way', () => {
    for (const [path, lang] of [
      ['/', null],
      ['/ru/', 'ru'],
      ['/RU', 'ru'],
      ['/de/guide/', 'de'],
      ['/ja/', 'ja'],
      ['/zh/guide/', 'zh'],
      ['/ar/', 'ar'],
      ['/en/', null],
      ['/guide/', null],
      ['/xx/', null],
    ] as const) {
      expect(pathLang(path), path).toBe(lang);
      expect(langFromPath(path), path).toBe(lang ?? 'en');
    }
  });
});

describe('home pages', () => {
  it('each language gets its own title, description, canonical and <html lang>', () => {
    for (const l of LANGS) {
      const html = renderHome(template, l);
      expect(html).toContain(`<html lang="${HTML_LANG[l]}"${l === 'ar' ? ' dir="rtl"' : ''}>`);
      expect(html.match(/<title>(.*?)<\/title>/)?.[1]).toBe(DICTS[l]['app.title'].replace(/&/g, '&amp;'));
      expect(html.match(/<title>/g)).toHaveLength(1);
      expect(html.match(/<meta name="description"/g)).toHaveLength(1);
      expect(canonical(html)).toBe(pageUrl('home', l));
      expect(html).toContain(`<meta property="og:url" content="${pageUrl('home', l)}"`);
    }
  });

  it('every page lists the same hreflang cluster, itself included, plus x-default', () => {
    const ref = hreflangs(renderHome(template, 'en'));
    expect(ref).toHaveLength(LANGS.length + 1);
    expect(ref).toContain(`x-default ${SITE_URL}/`);
    for (const l of LANGS) {
      expect(hreflangs(renderHome(template, l)), l).toEqual(ref);
      expect(ref).toContain(`${HTML_LANG[l]} ${pageUrl('home', l)}`);
    }
  });

  it('thirteen languages; Chinese is tagged with its script, Arabic is the one right-to-left page', () => {
    expect(LANGS).toHaveLength(13);
    expect(HTML_LANG.zh).toBe('zh-Hans');
    expect(hreflangs(renderHome(template, 'en'))).toContain(`zh-Hans ${SITE_URL}/zh/`);
    for (const l of LANGS) expect(renderHome(template, l).includes('dir="rtl"'), l).toBe(l === 'ar');
    expect(renderGuide('ar')).toContain('<html lang="ar" dir="rtl">');
  });

  it('the static shell says what the product is and links to the guide and the other languages', () => {
    const html = renderHome(template, 'ru');
    const shell = html.match(/<div id="root">([\s\S]*?)<\/div>/)?.[1] ?? '';
    expect(shell.match(/<h1>/g)).toHaveLength(1);
    expect(shell).toContain(DICTS.ru['app.description']);
    expect(shell).toContain('href="/ru/guide/"');
    for (const l of LANGS) if (l !== 'ru') expect(shell).toContain(`href="${pagePath('home', l)}"`);
  });

  it('structured data is valid JSON and describes a free web application', () => {
    const [data] = schemas(renderHome(template, 'de'));
    const app = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'WebApplication');
    expect(app.url).toBe(pageUrl('home', 'de'));
    expect(app.inLanguage).toBe('de');
    expect(app.offers.price).toBe('0');
    expect(JSON.stringify(data)).not.toContain('aggregateRating'); // no invented ratings
  });

  it('rendering twice changes nothing (dev server re-runs it)', () => {
    const once = renderHome(template, 'fr');
    expect(renderHome(once, 'fr')).toBe(once);
  });

  it('fails loudly when index.html loses its markers', () => {
    expect(() => renderHome('<html lang="en"><head></head><body></body></html>', 'en')).toThrow(/markers/);
  });
});

describe('guide pages', () => {
  it('every language has the same shape of content', () => {
    for (const l of LANGS) {
      expect(GUIDE[l].sections.map((s) => s.p.length), l).toEqual(GUIDE.en.sections.map((s) => s.p.length));
      expect(GUIDE[l].faq, l).toHaveLength(GUIDE.en.faq.length);
      expect(GUIDE[l].title.length, `${l} title`).toBeLessThanOrEqual(75);
      expect(GUIDE[l].description.length, `${l} description`).toBeLessThanOrEqual(175);
    }
  });

  it('interface names are substituted, none left unresolved', () => {
    expect(fill('«{{preset.hot}}»', 'en')).toBe('«Hot Volume»');
    for (const l of LANGS) {
      const html = renderGuide(l);
      expect(html, l).not.toMatch(/\{\{[\w.]+\}\}/);
      expect(html).toContain(DICTS[l]['preset.hot']);
    }
  });

  it('one h1, canonical, hreflang cluster, a way back to the app and FAQ markup matching the text', () => {
    for (const l of LANGS) {
      const html = renderGuide(l);
      expect(html.match(/<h1>/g), l).toHaveLength(1);
      expect(canonical(html)).toBe(pageUrl('guide', l));
      expect(hreflangs(html)).toHaveLength(LANGS.length + 1);
      expect(html).toContain(`class="cta" href="${pagePath('home', l)}"`);
      const faq = schemas(html)[0]['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage');
      expect(faq.mainEntity).toHaveLength(GUIDE[l].faq.length);
      for (const q of faq.mainEntity) expect(html).toContain(`<h3>${q.name.replace(/&/g, '&amp;')}</h3>`);
    }
  });

  it('escapes text', () => {
    expect(renderGuide('fr')).not.toMatch(/<p>[^<]*<(?!\/p>|a |\/a>)/);
  });
});

describe('sitemap and robots', () => {
  it('sitemap lists every page once with all its language versions', () => {
    const xml = renderSitemap('2026-12-09');
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toHaveLength(LANGS.length * 2);
    expect(new Set(locs).size).toBe(locs.length);
    for (const l of LANGS) expect(locs).toEqual(expect.arrayContaining([pageUrl('home', l), pageUrl('guide', l)]));
    expect(xml.match(/hreflang="x-default"/g)).toHaveLength(locs.length);
    expect(xml).toContain('<lastmod>2026-12-09</lastmod>');
  });

  it('robots keeps crawlers off the API and points to the sitemap', () => {
    const txt = renderRobots();
    expect(txt).toContain('Disallow: /api/');
    expect(txt).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  const manifest: WebManifest = {
    id: '/',
    name: 'VOL·RADAR — crypto anomaly radar',
    description: 'en',
    start_url: '/?source=pwa',
    shortcuts: [
      { name: 'Watchlist', url: '/?preset=watchlist&source=pwa' },
      { name: 'Matrix', url: '/?view=quadrant&source=pwa' },
      { name: 'Table', url: '/?view=table&source=pwa' },
    ],
  };

  it('each language gets a manifest with its own shortcut names; the app id never changes', () => {
    const ja = localManifest(manifest, 'ja');
    expect(ja.id).toBe('/');
    expect(ja.lang).toBe('ja');
    expect(ja.start_url).toBe('/ja/?source=pwa');
    expect(ja.shortcuts.map((s) => [s.name, s.url])).toEqual([
      [DICTS.ja['table.watch'], '/ja/?preset=watchlist&source=pwa'],
      [DICTS.ja['view.quadrant'], '/ja/?view=quadrant&source=pwa'],
      [DICTS.ja['view.table'], '/ja/?view=table&source=pwa'],
    ]);
    expect(localManifest(manifest, 'ar').dir).toBe('rtl');

    const files = buildSeoFiles(template.replace('</head>', '<link rel="manifest" href="/manifest.webmanifest"></head>'), '2026-12-09', manifest);
    expect(files['ar/index.html']).toContain('<link rel="manifest" href="/manifest.ar.webmanifest">');
    expect(files['index.html']).toContain('<link rel="manifest" href="/manifest.webmanifest">');
    expect(JSON.parse(files['manifest.ko.webmanifest']).name).toContain(DICTS.ko['brand.tagline']);
    expect(Object.keys(files).filter((f) => f.endsWith('.webmanifest'))).toHaveLength(LANGS.length - 1);
  });

  it('the build emits every file', () => {
    const files = Object.keys(buildSeoFiles(template, '2026-12-09')).sort();
    expect(files).toHaveLength(LANGS.length * 2 + 2);
    expect(files).toEqual(expect.arrayContaining(['index.html', 'guide/index.html', 'ru/index.html', 'ru/guide/index.html', 'sitemap.xml', 'robots.txt']));
  });
});

describe('vercel.json', () => {
  // Vercel rejects the whole deployment when this file does not match its schema
  it('header rules are well-formed: a source and a flat list of key / value pairs', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: { source: string; headers: Record<string, unknown>[] }[] };
    for (const rule of config.headers) {
      expect(typeof rule.source).toBe('string');
      expect(rule.headers.length).toBeGreaterThan(0);
      for (const h of rule.headers) expect(Object.keys(h).sort()).toEqual(['key', 'value']);
    }
    expect(config.headers.find((r) => r.source === '/api/(.*)')?.headers).toEqual([{ key: 'X-Robots-Tag', value: 'noindex' }]);
  });
});
