import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Serves `/api/markets` during `vite dev` using the very same module that runs
 * as the Vercel Serverless Function — no Vercel CLI and no API keys required.
 */
function devMarketsApi(): Plugin {
  return {
    name: 'vol-radar:dev-markets-api',
    configureServer(server) {
      server.middlewares.use('/api/markets', async (req, res) => {
        try {
          const mod = (await server.ssrLoadModule('/api/markets.ts')) as typeof import('./api/markets');
          const page = mod.parsePage(new URL(req.url ?? '/', 'http://localhost').searchParams.get('page'));
          const payload = await mod.buildMarketsPayload(page);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(payload));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devMarketsApi()],
});
