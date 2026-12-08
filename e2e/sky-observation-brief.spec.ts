import { test, expect } from '@playwright/test';

// The PWA service worker would answer chart-artwork.js before page.route can abort it (WebKit), so block it for these tests.
test.use({ serviceWorkers: 'block' });

test.setTimeout(90_000); // CI runners cold-start Vite on the first test; keep every test in this file clear of the 30s default

test('dated observation distinguishes current from archived and links to its source', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-12T01:00:00Z'));
  await page.goto('/sky-events');
  const observation = page.locator('details#sky-observation-record');
  await expect(observation).not.toHaveAttribute('open', '');
  const brief = page.locator('#sky-week .sky-observation-brief');
  await expect(brief.locator('time')).toHaveAttribute('datetime', '2026-11-12');
  await expect(brief.getByRole('status')).not.toContainText(/not yet|尚未/i);
  await page.clock.setFixedTime(new Date('2026-11-15T01:00:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(brief.getByRole('status')).toContainText(/not yet|尚未/i);
  await expect(brief.locator('time')).toHaveAttribute('datetime', '2026-11-14');
  await brief.getByRole('link').click();
  await expect(page).toHaveURL(/#sky-observation-record$/);
  await expect(page.locator('#sky-observation-record .daily-sky')).toBeVisible();
});

test('weekly card hides expired copy and uses the next dated snapshot when available', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-23T01:00:00Z'));
  await page.goto('/sky-events');
  const card = page.locator('#sky-week');
  await expect(card.getByRole('status')).toHaveText(/待更新|Awaiting/);
  await expect(card.locator('time, .sky-observation-brief-moon')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-11-27T01:00:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(card.locator('time')).toHaveText('2026-11-27');
  await expect(card).toContainText('93.8%');
});

test('summary stays readable at mobile and desktop widths in each language', async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.setFixedTime(new Date('2026-11-13T01:00:00Z'));
  await page.goto('/sky-events');
  const brief = page.locator('#sky-week .sky-observation-brief');
  for (const width of [320, 390, 430, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of ['day', 'night']) {
      await page.evaluate((mode) => mode === 'night' ? document.documentElement.setAttribute('data-zw-theme', 'night') : document.documentElement.removeAttribute('data-zw-theme'), theme);
      for (const option of await page.locator('[data-language-switcher]').first().getByRole('radio').all()) {
        await option.click();
        await expect(brief.getByRole('status')).toBeVisible();
        await expect(brief.locator('time')).toHaveText('2026-11-13');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const box = await brief.getByRole('link').boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
    }
  }
});

test('interpretive-first reading and upper SkyUniverse work while lower SkyCurrentMotion is absent', async ({ page }, testInfo) => {
  await page.clock.setFixedTime(new Date('2026-11-04T01:00:00Z'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sky-events');
  const universe = page.locator('.sky-universe-section');
  await expect(universe).toBeVisible();
  const chart = universe.locator('iframe').contentFrame();
  await expect(chart.locator('canvas')).toBeVisible();
  await expect(chart.locator('.planet-shortcuts > button')).toHaveCount(8);
  await expect(page.locator('.sky-current-motion')).toHaveCount(0);
  await expect(page.locator('.sky-motion-dial')).toHaveCount(0);
  const impact = page.locator('.sky-event-impact');
  await expect(impact).toBeVisible();
  await expect(impact.locator('.sky-impact-points > li')).toHaveCount(4);
  await expect(page.locator('details.sky-impact-more')).not.toHaveAttribute('open', '');
  await expect(page.locator('details.sky-event-details')).not.toHaveAttribute('open', '');
  await expect(page.locator('details.sky-science-details')).not.toHaveAttribute('open', '');
  await expect(page.locator('details#sky-observation-record')).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const universeTop = (await universe.boundingBox())!.y;
  const impactTop = (await impact.boundingBox())!.y;
  const scienceTop = (await page.locator('details.sky-science-details').boundingBox())!.y;
  expect(universeTop).toBeLessThan(impactTop);
  expect(impactTop).toBeLessThan(scienceTop);
  await page.locator('details.sky-science-details > summary').click();
  await expect(page.locator('details.sky-science-details .science')).toBeVisible();
  await page.locator('details.sky-science-details > summary').click();
  await page.screenshot({ path: testInfo.outputPath('interpretive-first-390.png'), fullPage: true });
});

test('upper SkyUniverse controls and legend render cleanly without lower SkyCurrentMotion or horizontal overflow', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-04T01:00:00Z'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sky-events');
  const universe = page.locator('.sky-universe-section');
  await universe.scrollIntoViewIfNeeded();
  const chart = universe.locator('iframe').contentFrame();
  await expect(chart.locator('canvas')).toBeVisible();
  await expect(chart.locator('.planet-shortcuts > button')).toHaveCount(8);
  await expect(chart.locator('.chart-zoom input')).toBeVisible();
  await expect(chart.locator('footer')).toBeVisible();
  await expect(page.locator('.sky-current-motion')).toHaveCount(0);
  await expect(page.locator('.sky-motion-details')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Meta chart follows Sydney midnight and Today restores the date slider', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-12T12:59:00Z') });
  await page.clock.pauseAt(new Date('2026-11-12T12:59:59.900Z'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sky-events');
  const universe = page.locator('.sky-universe-section');
  await universe.scrollIntoViewIfNeeded();
  const chart = universe.locator('iframe').contentFrame();
  await expect(chart.locator('footer')).toContainText('2026-11-12');
  await page.clock.runFor(100);
  await expect(chart.locator('footer')).toContainText('2026-11-13');
  await chart.locator('button[aria-haspopup="dialog"]').click();
  const timeline = chart.locator('input[min="-30"]');
  await timeline.fill('5');
  await expect(chart.locator('footer')).toContainText('2026-11-18');
  await chart.getByRole('button', { name: /^(回到今天|Today)$/ }).click();
  await expect(chart.locator('footer')).toContainText('2026-11-13');
});

test('failed chart loading leaves the dated observation readable', async ({ page }) => {
  await page.route('**/sky-universe/chart-artwork.js*', (route) => route.abort());
  await page.goto('/sky-events');
  const universe = page.locator('.sky-universe-section');
  await universe.scrollIntoViewIfNeeded();
  await expect(universe.getByRole('status')).toContainText(/暫時無法顯示|暂时无法显示|unavailable/);
  const record = page.locator('details#sky-observation-record');
  await record.locator('summary').first().click();
  await expect(record.locator('.daily-sky')).toBeVisible();
});

test('Sydney midnight computes the next observation in both views without a deployment', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('zhaowu.locale', 'zh-Hant'));
  await page.clock.install({ time: new Date('2026-12-08T12:58:00Z') });
  await page.clock.pauseAt(new Date('2026-12-08T12:59:59.900Z'));
  await page.goto('/sky-events');
  const brief = page.locator('#sky-week .sky-observation-brief');
  await expect(brief.locator('time')).toHaveText('2026-12-08');
  await page.clock.runFor(100);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(brief.locator('time')).toHaveText('2026-12-09');
  await expect(brief.getByRole('status')).toHaveText('當日觀測紀錄');
  await brief.getByRole('link').click();
  await expect(page.locator('.daily-sky header time')).toHaveAttribute('datetime', '2026-12-09');
  await expect(page.locator('.daily-sky-stale')).toHaveCount(0);
});
