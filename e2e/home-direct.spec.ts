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
  for (const width of [320, 390, 430, 760, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await page.goto(home);
    const portals = page.locator('#wl-portals a');
    await expect(portals).toHaveCount(5);
    await checkLayout(page, portals);
    await expect(portals.nth(2)).toHaveAttribute('href', '/sky-events');
    await expect(portals.nth(3)).toHaveAttribute('href', '/wutong-study');
    await expect(portals.nth(4)).toHaveAttribute('href', '/serial/vol1');
    await expect(page.locator('.zw-study, .zw-daily-entries')).toHaveCount(0);
    const boxes = await portals.evaluateAll(links => links.map(link => link.getBoundingClientRect().toJSON()));
    for (const box of boxes) {
      expect(box.width).toBeCloseTo(box.height, 0);
      expect(box.width).toBeCloseTo(boxes[0].width, 0);
      expect(box.height).toBeCloseTo(boxes[0].height, 0);
    }
    if (width >= 760) {
      expect(new Set(boxes.map(box => box.y)).size).toBe(1);
    } else {
      expect(boxes[0].x).toEqual(boxes[2].x);
      expect(boxes[1].x).toEqual(boxes[3].x);
      expect(boxes[0].y).toEqual(boxes[1].y);
      expect(boxes[2].y).toEqual(boxes[3].y);
      expect(boxes[4].y).toBeGreaterThan(boxes[3].y);
      expect(boxes[4].x).toBeCloseTo((boxes[0].x + boxes[1].x) / 2, 0);
    }
  }
});

test('homepage supports all three languages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(home);
  const toggle = page.locator('.zw-langpick__toggle');
  for (const [language, skyTitle, studyTitle, serialTitle] of [
    ['繁體中文', '今日星象', '梧下文房', '九天破妄記'],
    ['简体中文', '今日星象', '梧下文房', '九天破妄記'],
    ['English', 'Today’s sky', 'The Wutong Study', 'Jiu Tian Po Wang Ji'],
  ] as const) {
    await toggle.click();
    await page.getByRole('radio', { name: language, exact: true }).click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    if (language !== '简体中文') await expect(toggle).toHaveText('中 / EN');
    const portalTitles = language === 'English'
      ? ['In-depth reading', 'Destiny book']
      : language === '简体中文' ? ['深度解读', '命书'] : ['深度解讀', '命書'];
    await expect(page.locator('#wl-portals strong')).toHaveText([...portalTitles, skyTitle, studyTitle, serialTitle]);
    const serial = page.locator('#wl-portals a[href$="/serial/vol1"]');
    const titleFits = await serial.evaluate(tile => {
      const title = tile.querySelector('strong')!;
      const range = document.createRange();
      range.selectNodeContents(title);
      const text = range.getBoundingClientRect();
      const arrow = tile.querySelector('i')!.getBoundingClientRect();
      return range.getClientRects().length === 1 && text.right <= arrow.left;
    });
    expect(titleFits).toBe(true);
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
  await page.locator('a[href="#wl-portals"]').click();
  const portals = page.locator('#wl-portals');
  await expect(portals).toBeInViewport();
  await expect(portals.locator('a').nth(0)).toHaveAttribute('href', '/sample-report');
  await portals.locator('a').nth(1).click();
  await expect(page.locator('#birth-form')).toBeVisible();
});

test('Wutong Study lists each destination once across the guide and site shell', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('zhaowu.display-language', 'zh-Hant'));
  await page.goto('/wutong-study');
  const guide = page.getByRole('main');
  await expect(guide.getByRole('heading', { level: 1 })).toHaveText('梧下文房');
  await expect(guide.getByRole('link')).toHaveCount(23);
  const hrefs = await guide.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(new Set(hrefs).size).toBe(hrefs.length);
  for (const href of ['/#birth-form', '/history', '/updates']) {
    await expect(guide.locator(`a[href="${href}"]`)).toHaveCount(1);
    await expect(page.locator(`a[href="${href}"]`)).toHaveCount(1);
  }
  await expect(guide.getByRole('link', { name: '今日星象' })).toHaveCount(1);
  await expect(guide.getByRole('heading', { name: '查今日' })).toHaveCount(0);
});
