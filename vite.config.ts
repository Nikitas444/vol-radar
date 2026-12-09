import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Serves `/api/*` during `vite dev` with the very same modules that run as Vercel Serverless
 * Functions — no Vercel CLI and no API keys required.
 */
function devApi(): Plugin {
  return {
    name: 'vol-radar:dev-api',
    configureServer(server) {
      for (const name of ['markets', 'search', 'chart']) {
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

const IMAGE_HOSTS = /^https:\/\/(coin-images\.coingecko\.com|assets\.coingecko\.com|static\.coinpaprika\.com)\//;

export default defineConfig({
  // `vite preview` (built app + service worker) has no serverless runtime: use the deployed API
  // (E2E=1: end-to-end tests mock /api themselves and must never reach production)
  preview: process.env.E2E ? {} : { proxy: { '/api': { target: 'https://vol-radar.vercel.app', changeOrigin: true } } },
  plugins: [
    react(),
    tailwindcss(),
    devApi(),
    VitePWA({
      // the app asks before reloading into a new version (see UpdatePrompt)
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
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
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // the link-preview picture is for crawlers only: keep it out of the offline cache
        globIgnores: ['**/og.png'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/_vercel\//],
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
            urlPattern: ({ url }) => url.pathname === '/api/chart' || url.pathname === '/api/search',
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
