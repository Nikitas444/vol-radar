import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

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

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
});
