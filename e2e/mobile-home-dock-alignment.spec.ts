import { expect, test, type Locator } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, locale: 'zh-TW', serviceWorkers: 'block' });

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  const bounds = await locator.boundingBox();
  if (!bounds) throw new Error(`Missing bounds for ${locator}`);
  return bounds;
}

test('mobile homepage keeps the winter quote, fixed corner dock and footer aligned', async ({ page }) => {
  // The quote only renders for seasonal skins.
  await page.route('**/api/owner-data?view=site-skin', route =>
    route.fulfill({ json: { configured: true, skin: 'solar-minor-snow' } }));
  await page.goto('/?zw_entry=home', { waitUntil: 'networkidle' });
  const explore = page.locator('.wl-explore');
  await expect(explore).toContainText('開始免費排盤');
  const quote = await box(page.locator('.zw-winter-quote'));
  expect(quote.y).toBeGreaterThanOrEqual((await box(explore)).y);

  const sheet = page.locator('.zhaowu-home-sheet-shell');
  await expect(sheet).toHaveCSS('overflow-y', 'auto');
  await sheet.evaluate(el => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
  await expect.poll(() => sheet.evaluate(el =>
    Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop))).toBeLessThanOrEqual(1);

  const dock = page.locator('.zhaowu-site-utility-dock');
  await expect(dock).toHaveCSS('position', 'fixed');
  const group = dock.locator(':scope > .zhaowu-site-utility-buttons');
  await expect(group).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const buttons = group.locator(':scope > button');
  await expect(buttons).toHaveCount(2);
  const frame = await box(group);
  const dockBox = await box(dock);
  expect(dockBox.x + dockBox.width).toBeLessThanOrEqual(390);
  expect(dockBox.y + dockBox.height).toBeLessThanOrEqual(844);
  expect(dockBox.x).toBeGreaterThan(195);
  const first = await box(buttons.first());
  for (const button of await buttons.all()) {
    const bounds = await box(button);
    const icon = await box(button.locator('.zhaowu-site-utility-icon'));
    const radius = await button.evaluate(el => getComputedStyle(el).borderRadius);
    expect(radius).not.toBe('0px');
    expect(bounds.width).toBeGreaterThanOrEqual(44);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    expect(bounds.width).toBe(first.width);
    expect(bounds.height).toBe(first.height);
    expect(bounds.x).toBe(first.x);
    expect(bounds.x).toBeGreaterThanOrEqual(frame.x);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(frame.x + frame.width);
    expect(Math.abs(icon.x + icon.width / 2 - bounds.x - bounds.width / 2)).toBeLessThanOrEqual(2);
    expect(Math.abs(icon.y + icon.height / 2 - bounds.y - bounds.height / 2)).toBeLessThanOrEqual(2);
  }

  const footer = page.locator('.zhaowu-site-footer');
  const latest = await box(footer.locator('[data-latest-change-report]'));
  await expect(footer.locator('.zhaowu-home-login-inline')).toHaveCount(0);
  const visits = await box(footer.locator('.zhaowu-site-views'));
  const rss = await box(footer.locator('a[data-rss-link][href="/feed.xml"]'));
  expect(latest.x + latest.width).toBeLessThanOrEqual(rss.x);
  expect(latest.y).toBe(rss.y);
  expect(Math.max(latest.y + latest.height, rss.y + rss.height)).toBeLessThanOrEqual(visits.y);
  const linksCenter = (latest.x + rss.x + rss.width) / 2;
  expect(Math.abs(visits.x + visits.width / 2 - linksCenter)).toBeLessThanOrEqual(1);
  expect(visits.y + visits.height).toBeLessThanOrEqual(dockBox.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
