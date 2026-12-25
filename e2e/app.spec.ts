import { expect, test, type Page } from '@playwright/test';
import { mockApi } from './mock-api';

/** picks a filter: a chip when the row fits, otherwise the dropdown the row collapses into */
async function pickPreset(page: Page, name: RegExp) {
  const chip = page.locator('button[aria-pressed]').filter({ hasText: name });
  if (await chip.count()) return chip.click();
  await page.locator('button[aria-haspopup=listbox]:not([aria-label])').click();
  await page.getByRole('option', { name }).click();
}

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  (page as unknown as { errors: string[] }).errors = errors;
  await mockApi(page);
});

test.afterEach(async ({ page }) => {
  expect((page as unknown as { errors: string[] }).errors, 'console errors').toEqual([]);
});

test('loads the bubble radar with default tabs and live data', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(page.getByRole('tab')).toHaveText(['1H', '24H', '7D', '30D']);
  await expect(page.getByRole('tab', { name: '24H' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('LIVE', { exact: false }).first()).toBeVisible();
});

test('header fits one row and nothing overflows the screen', async ({ page }) => {
  await page.goto('/?lang=de');
  await expect(page.getByRole('tab').first()).toBeVisible();
  const header = await page.locator('header').first().boundingBox();
  expect(header!.height).toBeLessThanOrEqual(66);
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((b) => (b as HTMLElement).offsetParent && b.getBoundingClientRect().right > window.innerWidth + 1)
      .map((b) => b.textContent),
  );
  expect(overflow).toEqual([]);
});

test('header stays in one row on a small laptop too', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const lang of ['de', 'ru', 'fr']) {
    await page.goto(`/?lang=${lang}`);
    await expect(page.getByRole('tab').first()).toBeVisible();
    expect((await page.locator('header').first().boundingBox())!.height).toBeLessThanOrEqual(66);
  }
});

test('rank pages load on demand and show the right coins', async ({ page }) => {
  const log = await mockApi(page);
  await page.goto('/?lang=en&view=table');
  await expect(page.locator('table tbody tr').first()).toContainText('1');
  await page.getByRole('button', { name: /Rank range/ }).click();
  await page.getByRole('option', { name: '101–200' }).click();
  await expect(page.locator('table tbody tr').first()).toContainText('101');
  expect(log.urls.some((u) => u.includes('page=2'))).toBe(true);
});

test('tab editor: add a 15M turnover tab, switch with keys, survive reload', async ({ page, isMobile }) => {
  await page.goto('/?lang=en');
  await page.getByRole('button', { name: 'Add tab' }).click();
  const editor = page.getByRole('listbox', { name: 'Edit tab' });
  await editor.getByRole('button', { name: '15M', exact: true }).click();
  await editor.getByRole('button', { name: 'Vol / MCap turnover' }).click();
  await editor.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('tab')).toHaveText(['1H', '24H', '7D', '30D', '15M · Vol/MCap']);
  await expect(page.getByRole('tab', { name: '15M · Vol/MCap' })).toHaveAttribute('aria-selected', 'true');
  if (!isMobile) {
    await page.keyboard.press('2');
    await expect(page.getByRole('tab', { name: '24H' })).toHaveAttribute('aria-selected', 'true');
  }
  await page.reload();
  await expect(page.getByRole('tab')).toHaveCount(5);
});

test('search finds coins outside the loaded page, opens the panel and stars it', async ({ page, isMobile }) => {
  await page.goto('/?lang=en');
  await expect(page.getByRole('tab').first()).toBeVisible();
  if (isMobile) await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('textbox', { name: /Search coin/ }).fill('alt150');
  await page.getByRole('button', { name: /ALT150/ }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('heading')).toHaveText('Altcoin #150');
  await panel.getByRole('button', { name: /Add to Watchlist/i }).click();
  expect(await page.evaluate(() => localStorage.getItem('vol-radar:watchlist'))).toContain('ALT150');
});

test('opening a found coin ends the search, so the other bubbles do not stay dimmed', async ({ page, isMobile }) => {
  await page.addInitScript(() => localStorage.setItem('vol-radar:watchlist', JSON.stringify(['BTC', 'ETH', 'SOL'])));
  await page.goto('/?lang=en');
  await pickPreset(page, /Watchlist/);
  // by label, not by role: on phones the empty field is folded away
  const field = page.locator('header input[aria-label^="Search coin"]');
  const panel = page.getByRole('dialog');
  const type = async (q: string) => {
    if (isMobile) await page.getByRole('button', { name: 'Search' }).click();
    await field.fill(q);
  };

  // picked from the list
  await type('alt150');
  await page.getByRole('button', { name: /ALT150/ }).click();
  await panel.getByRole('button', { name: /Add to Watchlist/i }).click();
  await expect(field).toHaveValue('');
  if (isMobile) await expect(field).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();

  // typed, then the bubble itself is tapped: the search ends with the card
  await type('btc');
  await field.blur();
  await expect(field).toHaveValue('btc');
  const box = (await page.locator('canvas').first().boundingBox())!;
  await expect(async () => {
    for (let y = 0.25; y < 0.85 && !(await panel.isVisible()); y += 0.1)
      for (let x = 0.15; x < 0.9 && !(await panel.isVisible()); x += 0.14) await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
    await expect(panel).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(field).toHaveValue('');
  if (isMobile) await expect(field).toBeHidden();
});

test('coin panel draws a price chart and switches range', async ({ page }) => {
  const log = await mockApi(page);
  await page.goto('/?lang=en&view=table');
  await page.locator('table tbody tr').first().click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('heading')).toHaveText('Bitcoin');
  await expect(panel.locator('svg path').first()).toBeVisible();
  await panel.getByRole('radio', { name: '1Y' }).click();
  await expect.poll(() => log.urls.some((u) => u.includes('/api/chart') && u.includes('days=365'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
});

test('PWA manifest is linked and complete', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.map((i: { purpose: string }) => i.purpose)).toContain('maskable');
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
});

test('zoom: pinch / wheel zooms in and pauses, Resume or Fit zooms back out', async ({ page, isMobile }) => {
  await page.goto('/?lang=en');
  await expect(page.getByRole('tab').first()).toBeVisible();
  const box = (await page.locator('canvas').first().boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const fit = page.getByRole('button', { name: 'Fit' });

  /** two fingers spreading apart (phones) or the scroll wheel (desktop) */
  const zoomIn = async () => {
    if (isMobile) {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', d: number) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }],
        });
      await touch('touchStart', 30);
      for (const d of [50, 80, 110, 140]) await touch('touchMove', d);
      await touch('touchEnd', 0);
    } else {
      await page.mouse.move(cx, cy);
      await page.mouse.wheel(0, -400);
    }
  };

  await expect(fit).toBeHidden();
  await zoomIn();
  await expect(fit).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resume' }).first()).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden(); // a pinch is not a tap on a bubble

  // back to the whole field: the pause that zooming set is lifted
  await fit.click();
  await expect(fit).toBeHidden();
  await expect(page.getByRole('button', { name: 'Freeze' }).first()).toBeVisible();

  await zoomIn();
  await expect(fit).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).first().click();
  await expect(fit).toBeHidden();
  await expect(page.getByRole('button', { name: 'Freeze' }).first()).toBeVisible();

  // a pause the visitor set by hand survives zooming in and back out
  await page.getByRole('button', { name: 'Freeze' }).first().click();
  await zoomIn();
  await expect(fit).toBeVisible();
  await fit.click();
  await expect(fit).toBeHidden();
  await expect(page.getByRole('button', { name: 'Resume' }).first()).toBeVisible();
});

test('language pages: /ru/ opens in Russian whatever the browser says, switching language moves the address', async ({ page, request }) => {
  await page.goto('/ru/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page).toHaveTitle(/криптопузыри/i);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/ru\/$/);
  await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(14);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/криптопузыри/i);
  await expect(page.getByRole('tab').first()).toBeVisible();

  await page.getByRole('button', { name: 'Язык' }).click();
  await page.getByRole('option', { name: 'Deutsch' }).click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');

  // what a crawler without JavaScript gets: the product in words and links onward
  const raw = await (await request.get('/ru/')).text();
  expect(raw).toContain('<h1>');
  expect(raw).toContain('href="/ru/guide/"');
});

test('Arabic: the page reads right to left, the canvas does not; numbers and ranges keep their order', async ({ page }) => {
  await mockApi(page);
  await page.goto('/ar/?view=quadrant');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.getByRole('radio', { name: 'مصفوفة' })).toBeChecked();
  // the field, its axes and labels are never mirrored
  await expect(page.locator('canvas').first()).toHaveAttribute('dir', 'ltr');
  expect(await page.locator('canvas').first().evaluate((c) => getComputedStyle(c).direction)).toBe('ltr');
  // «1–100» must not turn into «100–1»
  expect(await page.getByRole('button', { name: /نطاق الترتيب/ }).locator('span[dir=ltr]').textContent()).toBe('1–100');
  // the picker marks the right-to-left language and offers all thirteen
  await page.getByRole('button', { name: /اللغة/ }).click();
  await expect(page.getByRole('option')).toHaveCount(13);
  await expect(page.getByRole('option', { name: /العربية/ })).toContainText('RTL');
  await page.getByRole('option', { name: /日本語/ }).click();
  await expect(page).toHaveURL(/\/ja\/\?view=quadrant$/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('radio', { name: 'マトリクス' })).toBeChecked();
});

test('new language pages: Hindi, Chinese, Korean and the Arabic guide are served with their own tags', async ({ page, request }) => {
  await mockApi(page);
  await page.goto('/zh/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
  await expect(page.getByRole('radio', { name: '气泡' })).toBeChecked();
  await page.goto('/hi/?view=table');
  await expect(page.getByRole('columnheader', { name: /कीमत/ })).toBeVisible();
  await page.goto('/ko/?view=table');
  await expect(page.getByRole('columnheader', { name: /가격/ })).toBeVisible();

  const guide = await (await request.get('/ar/guide/')).text();
  expect(guide).toContain('<html lang="ar" dir="rtl">');
  expect(guide).toContain('hreflang="zh-Hans"');
  const manifest = await (await request.get('/manifest.tr.webmanifest')).json();
  expect(manifest.shortcuts.map((s: { name: string }) => s.name)).toEqual(['İzleme listesi', 'Matris', 'Tablo']);
  expect(await (await request.get('/sitemap.xml')).text()).toContain('https://vol-radar.vercel.app/id/guide/');
});

test('quantum-resistant coins: reached from the filter, plain HTML, leads back to the filter', async ({ page }) => {
  await mockApi(page);
  await page.goto('/ru/?preset=quantum');
  await page.getByTestId('quantum-note').getByRole('link').click();
  await expect(page).toHaveURL(/\/ru\/quantum-resistant-coins\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Квантовоустойчивые');
  expect(await page.locator('script[src]').count()).toBe(0);
  await expect(page.getByRole('row').filter({ hasText: 'Zcash' })).toContainText('17 декабря 2026');
  // the table may scroll, the page must not
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Посмотреть эти монеты на радаре' }).first().click();
  await expect(page.getByTestId('quantum-note')).toBeVisible();
});

test('the app links to the guide: a button on computers, a line in the settings on phones', async ({ page, isMobile }) => {
  await mockApi(page);
  await page.goto('/?lang=en');
  if (isMobile) await page.getByRole('button', { name: 'Appearance and effects' }).click();
  await page.getByRole('link', { name: 'How to read the radar' }).click();
  await expect(page).toHaveURL(/\/guide\/$/);
});

test('guide page is plain HTML with a way into the app; sitemap and robots are served', async ({ page, request }) => {
  await page.goto('/de/guide/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.locator('script[src]').count()).toBe(0);
  await page.getByRole('link', { name: 'Radar öffnen' }).first().click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(page.getByRole('tab').first()).toBeVisible();

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain('/ru/guide/');
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /api/');
});

test('a pinch outside the bubble field must not zoom the page itself', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.getByRole('tab').first()).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).touchAction)).toBe('pan-x pan-y');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('canvas')!).touchAction)).toBe('none');
});

test('coin panel: the chart never lies on top of the tiles below it, the panel scrolls instead', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 }); // a short phone screen: the panel is taller than the screen
  await page.goto('/?lang=en&view=table');
  await page.locator('table tbody tr').first().click();
  const panel = page.getByRole('dialog');
  const chart = panel.locator('svg[role=img]');
  await expect(chart).toBeVisible();
  const firstTile = panel.getByRole('button', { name: /^1H/ });
  const chartBox = (await chart.boundingBox())!;
  const tileBox = (await firstTile.boundingBox())!;
  expect(chartBox.y + chartBox.height).toBeLessThanOrEqual(tileBox.y);
  // everything below is reachable by scrolling
  await panel.getByRole('link', { name: 'TradingView' }).last().scrollIntoViewIfNeeded();
  await expect(panel.getByRole('link', { name: 'TradingView' }).last()).toBeInViewport();
});

test('filters look through the whole top 300 and the rank range steps back', async ({ page }) => {
  const log = await mockApi(page);
  await page.goto('/?lang=en&view=table');
  const range = page.getByRole('button', { name: /Rank range/ });
  await range.click();
  await page.getByRole('option', { name: '101–200' }).click();
  await expect(page.locator('table tbody tr').first()).toContainText('101');

  const pick = (name: RegExp) => pickPreset(page, name);

  // a filter: every page is loaded and the range no longer claims 101–200
  await pick(/Gainers/);
  await expect(range).toHaveAccessibleName('Rank range: 1–300');
  await expect.poll(() => [1, 2, 3].every((n) => log.urls.some((u) => u.includes(`page=${n}`)))).toBe(true);
  // Bitcoin is rank 1: a filter bound to 101–200 could never show it
  await pick(/Layer 1/);
  await expect(page.locator('table tbody tr').filter({ hasText: 'BTC' })).toHaveCount(1);
  await range.click();
  await expect(page.getByRole('option', { selected: true })).toHaveCount(0);
  await page.keyboard.press('Escape');

  // the watchlist is not bound to ranks at all
  await pick(/Watchlist/);
  await expect(range).toHaveAccessibleName('Rank range: —');

  // picking a range is the way back to the plain list
  await range.click();
  await page.getByRole('option', { name: '201–300' }).click();
  await expect(range).toHaveAccessibleName('Rank range: 201–300');
  await expect(page.locator('table tbody tr').first()).toContainText('201');
});

test('trending: filter in search order, flame badges, and a hint that offers the coins outside the top 300', async ({ page }) => {
  const log = await mockApi(page);
  await page.goto('/?lang=en&view=table');
  await expect(page.locator('table tbody tr').first()).toBeVisible();
  // badges show without the filter too: BNB is first in the mocked list, BTC third
  await expect(page.locator('table tbody tr').filter({ hasText: 'BTC' }).getByTitle('Trending #3')).toBeVisible();

  await pickPreset(page, /Trending/);
  const rows = page.locator('table tbody tr');
  // only the two trending coins of the top 300, most searched first (not by rank)
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('BNB');
  await expect(rows.nth(1)).toContainText('BTC');

  // fewer than five made it: the hint offers the rest
  await expect(page.getByText('2 of 5 trending coins are in the top 300')).toBeVisible();
  await page.getByRole('button', { name: 'Show all 5' }).click();
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(1)).toContainText('FARA');
  expect(log.urls.some((u) => u.startsWith('/api/markets?ids=') && u.includes('far-coin-a'))).toBe(true);
  await expect(page.getByRole('button', { name: /Rank range/ })).toHaveAccessibleName('Rank range: —');

  // the coin panel names the place
  await rows.nth(0).click();
  await expect(page.getByRole('dialog').getByText('Trending #1')).toBeVisible();
  await page.keyboard.press('Escape');

  // bubbles, matrix and the share picture work under the filter
  await page.getByRole('radio', { name: 'Bubbles' }).click();
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.getByRole('radio', { name: 'Matrix' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  // the picture waits up to 3 s for logos before it is drawn
  await expect(page.getByRole('img', { name: 'Market snapshot preview' })).toBeVisible({ timeout: 15_000 });
});

test('trending: the hint can drop the filter, and a failing trending API breaks nothing', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en&view=table&preset=trending');
  await page.getByRole('button', { name: 'Reset filter' }).click();
  await expect(page.locator('table tbody tr').first()).toContainText('BTC');
  await expect(page.getByText(/trending coins are in the top 300/)).toBeHidden();

  // the list is unavailable: the app loads as usual, the filter is simply empty
  await page.route('**/api/trending', (route) => route.fulfill({ status: 502, body: '{}' }));
  await page.goto('/?lang=en&view=table&preset=top100');
  await expect(page.locator('table tbody tr').first()).toContainText('BTC');
  await expect(page.getByTitle(/Trending #/)).toHaveCount(0);
  // the browser itself reports the failed request in the console: expected here, anything else is not
  const errors = (page as unknown as { errors: string[] }).errors;
  expect(errors.every((e) => e.includes('502'))).toBe(true);
  errors.length = 0;
});

test('support: the heart next to the filters opens the donation page; an address is copied in one tap', async ({ page, context }) => {
  await mockApi(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/ru/?view=table');
  const link = page.getByRole('link', { name: 'Донат' });
  await expect(link.locator('svg')).toBeVisible();
  // it sits between the filter (chips or the dropdown) and «Без стейблкоинов»
  const stables = page.getByRole('checkbox', { name: 'Без стейблкоинов' });
  expect((await link.boundingBox())!.x).toBeLessThan((await stables.boundingBox())!.x);
  await link.click();

  await expect(page).toHaveURL(/\/ru\/support\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Донат');
  await expect(page.getByText('Это не финансовая рекомендация. Это финансовая просьба.')).toBeVisible();
  // one card at a time: TRON first
  const card = page.locator('section.card:visible');
  await expect(card).toHaveCount(1);
  await expect(card.locator('code')).toHaveText('TR4sGCxAGPDoBVpv79MjuexiRJGH4Aokjm');
  await expect(page.getByText('Спасибо!')).toBeHidden();
  await card.getByRole('button', { name: 'Копировать' }).click();
  await expect(card.locator('.copy')).toHaveText('Скопировано ✓');
  await expect(page.getByText('Спасибо!')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('TR4sGCxAGPDoBVpv79MjuexiRJGH4Aokjm');

  // the network of USDT is picked by its name
  const pick = (name: string) => page.locator('.pay label:visible').getByText(name, { exact: true });
  await pick('BNB Chain').click();
  await expect(card).toHaveCount(1);
  await expect(card.locator('.net')).toHaveText('USDT BNB Chain');
  await expect(card.locator('code')).toHaveText('0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5');
  // a coin with one network has no network row
  await pick('BTC').click();
  await expect(card).toHaveCount(1);
  await expect(card.locator('.net')).toHaveText('BTC Bitcoin');
  await expect(card.locator('code')).toHaveText('bc1q4ezj3s4dgdcdtc6g34cqg2xfper37cq30ayx8v');
  await expect(page.locator('.nets:visible')).toHaveCount(0);
  // USDC: five networks on three addresses
  await pick('USDC').click();
  await expect(card.locator('.net')).toHaveText('USDC Solana');
  await expect(card.locator('code')).toHaveText('ALoFdCLwRcPoeK4gu7B5P6uHqSb5S9vLfcQgk8QnVmoq');
  await pick('BNB Chain').click();
  await expect(card.locator('.net')).toHaveText('USDC BNB Chain');
  await expect(card.locator('code')).toHaveText('0xa8AB0dA532B7EEb4B3641Ba7b245eCF161868A74');
  await pick('Ethereum').click();
  await expect(card.locator('.net')).toHaveText('USDC Ethereum');
  await expect(card.locator('code')).toHaveText('0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5');
  // back to USDT: the network picked before is still there
  await pick('USDT').click();
  await expect(card).toHaveCount(1);
  await expect(card.locator('.net')).toHaveText('USDT BNB Chain');
  // the QR code is on screen on a computer; on a phone it waits behind a button
  const qr = card.getByRole('img', { name: 'QR · USDT BNB Chain' });
  if ((page.viewportSize()?.width ?? 0) <= 560) {
    await expect(qr).toBeHidden();
    await card.getByRole('button', { name: 'Показать QR' }).click();
  }
  await expect(qr).toBeVisible();
  // languages sit in a dropdown, as in the app
  const langs = page.locator('details.lang');
  await expect(langs.getByRole('link', { name: 'Deutsch' })).toBeHidden();
  await langs.locator('summary').click();
  await expect(langs.getByRole('link')).toHaveCount(13);
  await langs.getByRole('link', { name: 'Deutsch' }).click();
  await expect(page).toHaveURL(/\/de\/support\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spenden');
  await page.goBack();
  // and back into the app
  await page.getByRole('link', { name: /Открыть радар/ }).click();
  await expect(page).toHaveURL(/\/ru\/$/);
});

test('filters and rank ranges show the average move of their coins', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en&view=table');
  await expect(page.locator('table tbody tr').first()).toBeVisible();
  const pct = /[+−]?\d+(\.\d+)?%/;
  await page.getByRole('button', { name: /Rank range/ }).click();
  // pages 2 and 3 arrive in the background, without being opened
  for (const r of ['1–100', '101–200', '201–300']) await expect(page.getByRole('option', { name: r })).toContainText(pct);
  await page.keyboard.press('Escape');

  await pickPreset(page, /Gainers/);
  await expect(page.locator('button[title^="Gainers"]')).toContainText(/\+\d/);
  await expect(page.locator('button[title^="Gainers"]')).toHaveAttribute('title', /\d+ coins, 24H average \+/);
});

test('settings: palette recolours the page and is remembered; the sample bursts a bubble', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en');
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.getByRole('button', { name: 'Appearance and effects' }).click();
  await page.getByRole('radio', { name: 'Blue / orange' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'blue');
  await page.getByRole('switch', { name: 'Sound' }).click();
  await expect(page.getByRole('switch', { name: 'Sound' })).toHaveAttribute('aria-checked', 'false');
  await page.waitForTimeout(1200); // the bubbles have grown
  await page.getByRole('button', { name: 'Show a sample' }).click();
  await expect(page.getByTestId('fx-caption')).toContainText('in 5 minutes');
  await expect(page.getByTestId('fx-caption')).toContainText(/\+[234]\.\d%/);
  await expect(page.getByTestId('fx-caption')).toBeHidden({ timeout: 8000 });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'blue');
});

test('a coin that jumps on Binance gets its fireworks and a fresh price', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones ask for prices every 10 s instead of the stream');
  const log = await mockApi(page);
  await page.goto('/?lang=en');
  await expect.poll(() => log.binance !== null).toBe(true);
  await page.waitForTimeout(1500);
  const eth = log.coins.find((c) => c.symbol === 'ETH')!;
  const say = (k: number) => log.binance!.send(JSON.stringify([{ s: 'ETHUSDT', c: String(eth.price * k) }]));
  say(1);
  await expect(page.getByText('+ Binance')).toBeVisible();
  say(1.045);
  say(1.046);
  await expect(page.getByTestId('fx-caption')).toContainText('ETH');
  await expect(page.getByTestId('fx-caption')).toContainText('+4.6%');
});

test('on air: controls hide, the view keeps going, the way out brings everything back', async ({ page, isMobile }) => {
  await mockApi(page);
  await page.goto('/?lang=en&view=table');
  if (isMobile) await page.getByRole('button', { name: 'Appearance and effects' }).click();
  await page.getByRole('button', { name: 'On air' }).click();
  await expect(page.locator('header')).toBeHidden();
  await expect(page.getByTestId('air-title')).toContainText('24H');
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.mouse.move(200, 300);
  await page.getByRole('button', { name: 'Exit' }).click();
  await expect(page.locator('header')).toBeVisible();
  // the visitor's own view was not touched
  await expect(page.locator('table')).toBeVisible();
});

test('quantum filter: explains the two stages, the table and the coin card name them', async ({ page }) => {
  await mockApi(page);
  await page.goto('/?lang=en&view=table&preset=quantum');
  await expect(page.getByTestId('quantum-note')).toContainText('Testing');
  const row = (s: string) => page.locator('table tbody tr').filter({ has: page.getByText(s, { exact: true }) }).first();
  await expect(row('NEAR')).toContainText('Live');
  await expect(row('ETH')).toContainText('Testing');
  await row('ETH').click();
  await expect(page.getByTestId('quantum-row')).toContainText('Testing');
  await expect(page.getByTestId('quantum-row').getByRole('link')).toHaveAttribute('href', /^https:/);
});
