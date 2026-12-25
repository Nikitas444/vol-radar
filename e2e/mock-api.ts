import type { Page, Route, WebSocketRoute } from '@playwright/test';
import { generateMock, makePayload } from '../api/markets';
import type { Coin } from '../src/types/market';

/** Deterministic market built with the API's own mock generator (pages 1–3). */
function market(): Record<number, Coin[]> {
  const now = Date.UTC(2026, 0, 15, 12);
  const pages: Record<number, Coin[]> = {};
  for (const p of [1, 2, 3]) {
    // real-looking ids so the coin panel requests /api/chart like it does for CoinGecko coins
    pages[p] = generateMock(now, p).map((c) => ({ ...c, id: c.geckoId ?? c.id }));
  }
  return pages;
}

const json = (route: Route, body: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

export interface ApiLog {
  urls: string[];
  /** the Binance price stream of the page, silent unless a test speaks into it */
  binance: WebSocketRoute | null;
  coins: Coin[];
}

/** Every /api request is answered here; anything unexpected fails loudly. */
export async function mockApi(page: Page): Promise<ApiLog> {
  const pages = market();
  const all = [...pages[1], ...pages[2], ...pages[3]];
  const log: ApiLog = { urls: [], binance: null, coins: all };
  await page.routeWebSocket(/binance/, (ws) => void (log.binance = ws));
  // Vercel Web Analytics exists only on Vercel: answer its script locally so tests never report page views
  await page.route('**/_vercel/**', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    log.urls.push(url.pathname + url.search);
    const q = url.searchParams;
    switch (url.pathname) {
      case '/api/v3/ticker/price':
        return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
      case '/api/markets': {
        if (q.get('ids')) {
          const ids = q.get('ids')!.split(',');
          // coins outside the rank pages (far-coin-*) are made up on the spot
          const far = ids
            .filter((id) => id.startsWith('far-coin-'))
            .map((id, i) => ({ ...pages[3][i], id, geckoId: id, symbol: `FAR${id.slice(-1).toUpperCase()}`, name: `Far Coin ${id.slice(-1).toUpperCase()}`, rank: 600 + i, isStable: false }));
          return json(route, { coins: [...all.filter((c) => ids.includes(c.id)), ...far], updatedAt: Date.now() });
        }
        const n = Number(q.get('page') ?? 1);
        return json(route, makePayload(pages[n] ?? pages[1], 'live', 'coingecko', Date.now()));
      }
      case '/api/search':
        return json(route, q.get('index') ? { coins: all.map((c) => ({ ...c, sparkline: [] })) } : { coins: [] });
      case '/api/trending':
        // two coins from the top 300 and three the rank pages do not have
        return json(route, {
          updatedAt: Date.now(),
          live: true,
          coins: [
            { id: pages[1][4].id, symbol: pages[1][4].symbol, name: pages[1][4].name, rank: 5, position: 1 },
            { id: 'far-coin-a', symbol: 'FARA', name: 'Far Coin A', rank: 640, position: 2 },
            { id: pages[1][0].id, symbol: pages[1][0].symbol, name: pages[1][0].name, rank: 1, position: 3 },
            { id: 'far-coin-b', symbol: 'FARB', name: 'Far Coin B', rank: 910, position: 4 },
            { id: 'far-coin-c', symbol: 'FARC', name: 'Far Coin C', rank: null, position: 5 },
          ],
        });
      case '/api/chart': {
        const days = Number(q.get('days'));
        const end = Date.now();
        const prices = Array.from({ length: 120 }, (_, i) => [end - (119 - i) * ((days * 86_400_000) / 119), 100 + Math.sin(i / 9) * 10]);
        return json(route, { id: q.get('id'), days, prices });
      }
      default:
        return route.fulfill({ status: 500, body: `unexpected ${url.pathname}` });
    }
  });
  return log;
}
