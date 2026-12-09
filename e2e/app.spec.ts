import { expect, test } from '@playwright/test';
import { mockApi } from './mock-api';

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
  await expect(page.locator('canvas')).toBeVisible();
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
  const box = (await page.locator('canvas').boundingBox())!;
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

  await fit.click();
  await expect(fit).toBeHidden();

  await zoomIn();
  await expect(fit).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).first().click();
  await expect(fit).toBeHidden();
  await expect(page.getByRole('button', { name: 'Freeze' }).first()).toBeVisible();
});
