import { test, expect, type Locator, type Page } from '@playwright/test';

const home = '/?zw_entry=home';

async function checkLayout(page: Page, targets: Locator) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const target of await targets.all()) {
    const box = await target.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
}

test('homepage entrances and scene at mobile and desktop sizes', async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => localStorage.setItem('zhaowu.display-language', 'zh-Hant'));
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await page.goto(home);
    const portals = page.locator('#wl-portals a');
    await expect(portals).toHaveCount(4);
    await checkLayout(page, portals);
    await expect(portals.nth(2)).toHaveAttribute('href', '/sky-events');
    await expect(portals.nth(3)).toHaveAttribute('href', '/wutong-study');
    await expect(page.locator('.zw-study, .zw-daily-entries')).toHaveCount(0);
    const boxes = await portals.evaluateAll(links => links.map(link => link.getBoundingClientRect().toJSON()));
    expect(boxes[0].x).toEqual(boxes[2].x);
    expect(boxes[1].x).toEqual(boxes[3].x);
    expect(boxes[0].y).toEqual(boxes[1].y);
    expect(boxes[2].y).toEqual(boxes[3].y);
  }
});

test('homepage supports all three languages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(home);
  const toggle = page.locator('.zw-langpick__toggle');
  for (const [language, titles, studyTitle] of [
    ['繁體中文', ['今日星象'], '梧下文房'],
    ['简体中文', ['今日星象'], '梧下文房'],
    ['English', ['Today’s sky'], 'The Wutong Study'],
  ] as const) {
    await toggle.click();
    await page.getByRole('radio', { name: language, exact: true }).click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    if (language !== '简体中文') await expect(toggle).toHaveText('中 / EN');
    const portalTitles = language === 'English'
      ? ['In-depth reading', 'Destiny book']
      : language === '简体中文' ? ['深度解读', '命书'] : ['深度解讀', '命書'];
    await expect(page.locator('#wl-portals strong')).toHaveText([...portalTitles, ...titles, studyTitle]);
  }
});

test('the menu opens by keyboard and the remaining entries reach the existing reading flows', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('zhaowu.display-language', 'zh-Hant'));
  await page.goto(home);
  const menu = page.locator('.wl-menu');
  await menu.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveJSProperty('open', true);
  await expect(menu.locator('a[href="/history"]')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveJSProperty('open', false);
  await page.locator('.wl-explore').click();
  const portals = page.locator('#wl-portals');
  await expect(portals).toBeInViewport();
  await expect(portals.locator('a').nth(0)).toHaveAttribute('href', '/sample-report');
  await portals.locator('a').nth(1).click();
  await expect(page.locator('#birth-form')).toBeVisible();
});
