import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA, type ManifestOptions } from 'vite-plugin-pwa';
import { buildSeoFiles, langFromPath, renderHome, type WebManifest } from './seo/pages';

/**
 * Serves `/api/*` during `vite dev` with the very same modules that run as Vercel Serverless
 * Functions — no Vercel CLI and no API keys required.
 */
function devApi(): Plugin {
  return {
    name: 'vol-radar:dev-api',
    configureServer(server) {
      for (const name of ['markets', 'search', 'chart', 'trending']) {
        server.middlewares.use(`/api/${name}`, async (req, res) => {
          const url = new URL(req.url ?? '/', 'http://localhost');
          const query = Object.fromEntries(url.searchParams);
          try {
            const mod = (await server.ssrLoadModule(`/api/${name}.ts`)) as {
              default: (req: unknown, res: unknown) => Promise<void>;
            };
            const shim = {
              setHeader: () => shim,
              status(code: number) {
                res.statusCode = code;
                return shim;
              },
              json(body: unknown) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.setHeader('Cache-Control', 'no-store');
                res.end(JSON.stringify(body));
              },
              end: () => res.end(),
            };
            await mod.default({ method: req.method, query }, shim);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
          }
        });
      }
    },
  };
}

/**
 * Search-engine pages (seo/pages.ts): a home page per language (/, /ru/ …), guide pages,
 * sitemap.xml, robots.txt and a web app manifest per language. In `vite dev` only the home page
 * is localised, by request path.
 */
function seoPages(): Plugin {
  let dev = false;
  return {
    name: 'vol-radar:seo-pages',
    enforce: 'post',
    configResolved(config) {
      dev = config.command === 'serve';
    },
    transformIndexHtml(html, ctx) {
      return dev ? renderHome(html, langFromPath(ctx.originalUrl ?? '/')) : html;
    },
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset') return;
      const files = buildSeoFiles(String(index.source), MANIFEST);
      index.source = files['index.html'];
      for (const [fileName, source] of Object.entries(files)) {
        if (fileName !== 'index.html') this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}

/** English; seo/pages.ts derives the other languages' manifests from it */
const MANIFEST: Partial<ManifestOptions> & WebManifest = {
  id: '/',
  name: 'VOL·RADAR — crypto anomaly radar',
  short_name: 'VOL·RADAR',
  description: 'Real-time crypto bubbles, volume anomalies and an editable timeframe radar.',
  start_url: '/?source=pwa',
  scope: '/',
  display: 'standalone',
  display_override: ['window-controls-overlay', 'standalone'],
  orientation: 'any',
  background_color: '#111111',
  theme_color: '#111111',
  categories: ['finance', 'utilities'],
  icons: [
    { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  shortcuts: [
    { name: 'Watchlist', url: '/?preset=watchlist&source=pwa', icons: [{ src: '/pwa-192.png', sizes: '192x192' }] },
    { name: 'Matrix', url: '/?view=quadrant&source=pwa', icons: [{ src: '/pwa-192.png', sizes: '192x192' }] },
    { name: 'Table', url: '/?view=table&source=pwa', icons: [{ src: '/pwa-192.png', sizes: '192x192' }] },
  ],
};

const IMAGE_HOSTS = /^https:\/\/(coin-images\.coingecko\.com|assets\.coingecko\.com|static\.coinpaprika\.com)\//;

export default defineConfig({
  // `vite preview` (built app + service worker) has no serverless runtime: use the deployed API
  // (E2E=1: end-to-end tests mock /api themselves and must never reach production)
  preview: process.env.E2E ? {} : { proxy: { '/api': { target: 'https://vol-radar.vercel.app', changeOrigin: true } } },
  plugins: [
    react(),
    tailwindcss(),
    devApi(),
    seoPages(),
    VitePWA({
      // the app asks before reloading into a new version (see UpdatePrompt)
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: MANIFEST,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // the donation pages (QR codes) and the quantum pages, 13 languages each, are opened rarely and
        // online: they do not belong in what every visitor downloads for offline use (nor does og.jpg)
        globIgnores: ['**/support/index.html', '**/quantum-resistant-coins/index.html', '**/google*.html', '**/yandex_*.html'],
        navigateFallback: '/index.html',
        // sitemap.xml / robots.txt opened in a tab must not get the app shell
        // the guide and support pages are static pages of their own, not routes of the app
        navigateFallbackDenylist: [/^\/api\//, /^\/_vercel\//, /\.(xml|txt)$/, /^\/([a-z]{2}\/)?(guide|support|quantum-resistant-coins)\/?$/],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // market data: always try the network; offline → the last good snapshot
            urlPattern: ({ url }) => url.pathname === '/api/markets',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-markets',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 40, maxAgeSeconds: 7 * 86_400 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => ['/api/chart', '/api/search', '/api/trending'].includes(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-extra',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 80, maxAgeSeconds: 2 * 86_400 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // coin logos rarely change — serve from cache, capped so phones don't fill up
            urlPattern: ({ url }) => IMAGE_HOSTS.test(url.href),
            handler: 'CacheFirst',
            options: {
              cacheName: 'coin-logos',
              expiration: { maxEntries: 600, maxAgeSeconds: 14 * 86_400 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
