# vol-radar

Crypto anomaly radar in the spirit of cryptobubbles.net — https://vol-radar.vercel.app
Repo: https://github.com/Nikitas444/vol-radar (branch `main`).

## Rules

- Reply to the owner in **Russian**.
- **`git push` to `main` deploys to production on Vercel immediately.** Commit freely on a branch, but never push without the owner's explicit OK.
- Browser checks run **headless only** (Playwright `headless: true`). Never open visible browser windows: they cover the owner's desktop.
- Never put secrets in code, commits or `VITE_*` variables. The CoinGecko key lives only in the Vercel env var `COINGECKO_DEMO_KEY` and is read in `api/*` on the server.
- Keep the design and behaviour unless asked to change them; the owner judges by the live site.

## Commands

```bash
npm run dev        # Vite dev server; /api/* served by a Vite plugin running the same api/*.ts modules
npm run build      # tsc (app + api) + vite build + service worker — must pass with 0 errors
npm run preview    # built app + PWA; /api is proxied to production (vite.config.ts)
npm test           # unit tests (Vitest, happy-dom), ~1 s — also run by the Vercel build: a failing test blocks the deploy
npm run e2e        # end-to-end (Playwright, headless): builds, serves with E2E=1 and mocks every /api call
```

No linter. Before committing: `npm test`, `npm run build` (typechecks app, api and tests) and, for UI changes, `npm run e2e`.

## Tests

- `tests/api/*` — API functions with a stubbed `fetch` (`stubFetch` in `tests/helpers.ts`); modules are re-imported per test because the API keeps warm-instance caches at module level.
- `tests/unit/*` — settings / tabs migration, layout maths, formatting, search, presets, colours, translations (same keys and placeholders in all thirteen languages).
- `e2e/*` — real browser flows; `e2e/mock-api.ts` answers /api from the API's own mock generator. Service workers are blocked there. `@playwright/test` is pinned to 1.61.1 to match the installed browsers.
- Add or update tests together with behaviour changes; never weaken an assertion just to make a test pass.

## Stack

Vite 8, React 19, TypeScript, Tailwind CSS v4, HTML5 Canvas, Vercel Serverless Functions (Node, ESM), vite-plugin-pwa (Workbox). No UI or state libraries; i18n is hand-written.

## Map

- `src/canvas/engine.ts` — `BubbleEngine` class: its own `requestAnimationFrame` loop, physics, hit-testing, pointer events (tap, drag), zoom camera (`src/canvas/camera.ts`: pinch, wheel / trackpad, double tap; zooming pauses the field, Resume or «Fit» zooms back out, zooming all the way out lifts that pause unless it was set by hand). Bubbles live in world coords; screen ↔ world via the camera. Driven from React by `src/components/BubbleCanvas.tsx` via `setOptions`; positions never go through React state.
- `src/canvas/drawBubble.ts` (bubble look, text, colour modes), `colors.ts`, `layout.ts` (`computeRadii`, matrix scales), `imageCache.ts` (logos; `crossOrigin` only for CORS hosts via `supportsCors`), `snapshot.ts` (PNG for Share).
- `src/canvas/sprites.ts` — each bubble's face is drawn once into its own small canvas and only moved per frame (redrawn when `spriteKey` changes, at most 16 a frame); anything new that changes a bubble's look must go into `spriteKey`. Zoomed in, bubbles are drawn directly. Contacts between floating bubbles act on speed, not position: position jumps are what made them tremble.
- `src/canvas/festive.ts` — New Year hats / gifts on the bubbles and in the Share picture, not in the matrix; coins with a star or flame wear the hat upright between the badges; on 25 December – 14 January by the visitor's date (`isFestiveSeason`).
- The watchlist is drawn `roomy` (engine option): smaller bubbles with air around them, a short list would otherwise fill the screen.
- Live prices: `src/lib/live.ts` + `src/hooks/useLive.ts` — the visitor's browser connects to Binance directly (stream on computers; every 10 s by REST on phones, with data saver, or when the stream is blocked), nothing goes through our API. A pair counts only if its price agrees with the snapshot (tickers collide). `useMarkets` lays the prices over the snapshot every 10 s (`applyLive`); the rim glimmers at once (`engine.glimmer`).
- Sharp moves: `MoveDetector` (±2% within 5 min, `MOVE_PCT`, confirmed by the next price, 10 min of silence per coin) → queue in `App.tsx` (`nextMove`: one show at a time, biggest first, a minute of silence after fireworks — `FIREWORKS_PAUSE_MS`, falls and the sample do not wait — none over an open card) → `FxLayer.tsx`: a rise swells and bursts the bubble (`engine.explode`), then `src/fx/fireworks.ts` on its own full-screen canvas and `src/fx/sound.ts` (synthesised, no files), both timed by one `planShow`; a fall is one quiet wave. Reduced motion: caption only. The sample button in the settings runs the same show.
- Settings (`SettingsMenu.tsx`, `src/lib/prefs.ts`, localStorage `vol-radar:prefs`): palette, live prices, events, sound. In the header from 640px, at the bottom on phones.
- Palettes: `PALETTES` in `canvas/colors.ts` (canvas, chart) and `:root[data-palette]` in `index.css` (interface) — change both. No hard-coded green / red elsewhere.
- «Quantum-ready» filter: `src/lib/quantum.ts`, a list kept by hand, by CoinGecko id, each with a source and one rule for the stage (live on mainnet / working in a public test network; plans do not count). Testing coins are `muted`: grey, dashed rim, a word at the bottom. The coin card shows the stage and the source for every listed coin. Re-check it (pqtracker.xyz, certik.com/post-quantum) and move `QUANTUM_CHECKED`; the date is shown to visitors.
- «On air» (`useAir.ts`, `AirOverlay.tsx`): full screen without controls, wake lock, filter and tab change in turn every 40 s; the visitor's own settings stay untouched.
- Black logos get a light disc (`needsDisc` in `imageCache.ts`), measured once per picture.
- Views: Bubbles (`physics`), Matrix (`quadrant`: X = % change over the tab's period, symlog; Y = Vol/MCap turnover, log), Table.
- Tabs: `src/lib/tabs.ts` + `src/components/TabBar.tsx`. Each tab sets period (15M 30M 1H 6H 12H 24H 7D 14D 30D 1Y), bubble size, text and colour. Stored in localStorage `vol-radar:settings`; old `tf`/`metric` settings migrate in `sanitizeSettings` (`src/lib/settings.ts`).
- Data on the client: `src/hooks/useMarkets.ts` (rank pages 1–100 / 101–200 / 201–300; page 1 always loaded for market sentiment; the rank range applies to the «All» preset only — the other pages follow in the background at most every 5 min, for the averages; any filter loads all three pages and looks through the whole top 300, and picking a range switches back to «All»; refresh every 60 s, paused in hidden tabs), `src/lib/api.ts` (search index, coins by id, chart), `src/hooks/useWatchlist.ts` (keyed by ticker plus a ticker → CoinGecko id map).
- Filters and rank ranges show the plain average change of their coins over the tab's period (`averageChange`, as on cryptobubbles.net); the number of coins is in the tooltip. `PresetRow` picks the layout by measuring: «name +1.3%» in one line → average under the name → dropdown.
- UI: `App.tsx`, `Header.tsx`, `ControlBar.tsx`, `SearchBox.tsx`, `CoinPanel.tsx` + `PriceChart.tsx`, `CoinTable.tsx`, `ShareDialog.tsx`, `PwaPrompts.tsx`, `Popover.tsx` (dropdown on desktop, bottom sheet on phones).
- i18n: `src/i18n/*.ts`. `en.ts` is the type reference; every key must exist in all thirteen languages (en es pt fr de ru hi tr zh id ja ko ar). A new language: its dictionary, `LANGS` / `LANG_NAME` / `LOCALE` in `src/i18n/index.ts`, `OG_LOCALE` in `seo/pages.ts`, its guide in `seo/copy.ts`, its quantum page in `seo/quantum-copy.ts`.
- Script details: `HTML_LANG` gives `<html lang>` and hreflang (`zh-Hans` for Chinese, so browsers pick a Simplified Chinese font; no CJK fonts are listed by name, the browser chooses by `lang`). Arabic numbers use Western digits (`ar-SA-u-ca-gregory-nu-latn`).
- Right to left (`ar`, `RTL_LANGS`): `<html dir="rtl">`, so components use logical classes (`ms-/me-/ps-/pe-/text-start/text-end/border-e/end-*`), never `ml-/mr-/pl-/pr-/left-/right-` for layout. Canvases (bubbles, matrix, snapshot) and the price chart stay left to right (`dir="ltr"`, `ctx.direction`); translated text drawn on a canvas goes through `fillTextAuto`, which gives an Arabic phrase its right-to-left base without mirroring positions. Formatted numbers are wrapped in Unicode isolates on RTL pages (`format.ts`), rank ranges in `dir="ltr"` / `isoRange`.

## SEO (`seo/`, built by the `seoPages` plugin in `vite.config.ts`)

- Language pages: `/` is English (and `x-default`), `/es/ /pt/ /fr/ /de/ /ru/ /hi/ /tr/ /zh/ /id/ /ja/ /ko/ /ar/` are static copies of `index.html` with their own title, description, canonical, hreflang cluster, Open Graph and JSON-LD (`seo/pages.ts`). Each also links its own web app manifest (`manifest.<lang>.webmanifest`: name, description and PWA shortcuts in that language, same `id`), derived from `MANIFEST` in `vite.config.ts`. The app takes its language from such a path first (`pathLang` in `src/i18n/index.ts`), then `?lang=`, the saved choice, the browser.
- `index.html` keeps two marker pairs, `seo:head` and `seo:shell`; the build fills them. The shell inside `#root` is the product in words for crawlers without JavaScript; it fades in only after 1.5 s, so visitors never see it flash.
- Guide: `/guide/`, `/ru/guide/` … — plain HTML without JavaScript, text in `seo/copy.ts` (`{{key}}` inserts the interface translation). FAQ there is mirrored into `FAQPage` JSON-LD.
- Quantum-resistant coins: `/quantum-resistant-coins/`, `/ru/quantum-resistant-coins/` … — plain HTML; the tables come from `src/lib/quantum.ts` (`name`, `scheme`, `since`, `eta`, `source`), the text from `seo/quantum-copy.ts`. Linked from the filter's note, the guide and the home shell; its button opens the filter in the app. After re-checking the list, read the text too (it names Bitcoin as not ready).
- The app itself links to the guide: «?» at the bottom on computers, a line in the settings on phones.
- Support: `/support/`, `/ru/support/` … — donation page: a line of humour written per language (`support.joke`, not a translation of one phrase), then the coin (USDT, USDC, BTC, ETH, SOL, GRAM — Toncoin under its new name) and, where a coin has several, its network — radio buttons + CSS, one card at a time, USDT on TRON first; networks are named one by one, never as «EVM». Addresses (USDT on seven networks, USDC on Solana, Base, Arbitrum, BNB Chain and Ethereum (three addresses: Solana; Base + Arbitrum + BNB Chain; Ethereum), ETH, BTC, SOL, GRAM) from `seo/support.ts`, copy button, QR codes hidden behind a button on phones and rendered at build time with `qrcode-generator` as inline SVG, so no client library). `noindex`, not in the sitemap. Opened by the square heart button next to the filters (`ControlBar.tsx`). `tests/unit/support.test.ts` checks every address checksum: never edit an address without it passing.
- `sitemap.xml` and `robots.txt` are generated too (`/api/` is closed to crawlers: every crawl would spend upstream quota). `lastmod` is the day a page's text changed, kept by hand in `INDEXED`: move it together with the text. The site address is `SITE_URL` in `seo/pages.ts`; `public/og.jpg` (1200×630) is the link-preview picture.
- `public/google*.html` and `public/yandex_*.html` prove to Google Search Console and Yandex Webmaster that the site is ours: keep them, removing one drops the access.
- New page or language → add it in `seo/pages.ts` (`buildSeoFiles`, sitemap) and extend `tests/unit/seo.test.ts`.

## API (`api/`, listed in `vercel.json` → `functions`; a new endpoint also goes into `devApi` in `vite.config.ts` and `e2e/mock-api.ts`)

- `markets.ts` — `?page=1..3` (100 coins each) or `?ids=a,b`. Chain: CoinGecko → warm in-memory copy → CoinPaprika → mock. Short periods (15m/30m/6h/12h) come from CoinPaprika `/tickers` (one call for all coins, matched by ticker + price, 4-min cache), with Binance rolling-window tickers (`data-api.binance.vision`) as backup. Coins without data keep `null` (shown as «—»).
- `search.ts` — `?index=1` (top-1000 index for local search) or `?q=` (whole-market fallback).
- `chart.ts` — `?id=&days=1|7|30|365`, thinned to ≤ 240 points.
- `trending.ts` — CoinGecko `/search/trending` (4 s timeout, 10-min CDN cache). Never fails: the last good list or an empty one. On the client: `useTrending` → `src/lib/trending.ts` (`trendPosition`: by CoinGecko id, by ticker only for coins without one) → the «Trending 🔥» preset (most searched first, inside the top 300; a hint offers the rest when fewer than 5 are there), flame badges on bubbles, in the table and the coin panel.
- Upstream calls use `fetchJsonCached` (memory cache, serves the last good copy on 429). CDN caching is set per endpoint through `Cache-Control` `s-maxage`.

## Gotchas

- Imports between `api/*.ts` files must use the `.js` extension (`./markets.js`): Vercel runs them as Node ESM and crashes with FUNCTION_INVOCATION_FAILED otherwise. `vite dev` hides this.
- The free CoinGecko tier rate-limits hard (429). Keep upstream calls cached and batched; don't add per-coin or per-keystroke upstream requests.
- Popovers render through a portal: the `.glass` backdrop-filter traps `position: fixed`.
- The service worker (`registerType: 'prompt'`) caches `/api/*` network-first. Users get a «new version» prompt after each deploy.
- After a push, wait until the new `assets/index-*.js` is served on the site before checking production. The CDN can serve the old build for a short while.
