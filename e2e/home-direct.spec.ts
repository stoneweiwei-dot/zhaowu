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
    const cards = page.locator('#wl-portals > .wl-tile');
    await expect(cards).toHaveCount(5);
    await checkLayout(page, cards.locator('a'));
    const destinations = [['/sample-report'], ['https://zhao-wu.com/novel-handoff/?to=/'], ['/#sky-events'], ['/wutong-study'], ['/pricing']];
    for (const [index, links] of destinations.entries()) {
      const card = cards.nth(index);
      await expect(card.locator('a')).toHaveCount(links.length);
      for (const [linkIndex, href] of links.entries()) {
        await expect(card.locator('a').nth(linkIndex)).toHaveAttribute('href', href);
      }
    }
    await expect(cards.nth(1).locator('img')).toHaveAttribute('src', '/home-tiles/serial-jiutian.webp');
    await expect(page.locator('.zw-study, .zw-daily-entries')).toHaveCount(0);
    const boxes = await cards.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
    for (const [index, box] of boxes.entries()) {
      expect(box.width).toBeGreaterThan(box.height);
      expect(box.width).toBeCloseTo(boxes[0].width, 0);
      expect(box.height).toBeCloseTo(boxes[0].height, 0);
      expect(box.x).toEqual(boxes[0].x);
      if (index > 0) expect(box.top).toBeGreaterThanOrEqual(boxes[index - 1].bottom);
    }
  }
});

test('homepage supports all three languages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(home);
  const toggle = page.locator('.zw-langpick__toggle');
  for (const [language, languageLabel, portalTitles] of [
    ['繁體中文', '繁體', ['深度解讀', '九天破妄記', '今日星象', '命理知識', '命書價目']],
    ['简体中文', '简体', ['深度解读', '九天破妄记', '今日星象', '命理知识', '命书价目']],
    ['English', 'EN', ['In-depth reading', 'The Ninefold Empyrean', 'Today’s sky', 'Chinese Astrology', 'Report prices']],
  ] as const) {
    await toggle.click();
    await page.getByRole('radio', { name: language, exact: true }).click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle.locator('span:not([aria-hidden="true"])')).toHaveText(languageLabel);
    await expect(page.locator('#wl-portals strong')).toHaveText([...portalTitles]);
    const handoff = new URL((await page.locator('#wl-portals > .wl-tile').nth(1).locator('a').getAttribute('href'))!);
    expect(handoff.origin).toBe('https://zhao-wu.com');
    expect(handoff.pathname).toBe('/novel-handoff/');
    expect(handoff.searchParams.get('to')).toBe(language === 'English' ? '/en/' : language === '简体中文' ? '/zh-hans/' : '/');
    expect([...handoff.searchParams.keys()]).toEqual(['to']);
    expect(handoff.hash).toBe('');
    for (const row of await page.locator('#wl-portals .wl-tile > a').all()) {
      const titleFits = await row.evaluate(anchor => {
        const range = document.createRange();
        range.selectNodeContents(anchor.querySelector('strong')!);
        const text = range.getBoundingClientRect();
        const arrow = anchor.querySelector('i')!.getBoundingClientRect();
        return range.getClientRects().length === 1 && text.right <= arrow.left;
      });
      expect(titleFits).toBe(true);
    }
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
  const portals = page.locator('#wl-portals');
  await expect(portals).toBeVisible();
  await expect(portals.locator('a').nth(0)).toHaveAttribute('href', '/sample-report');
  await page.locator('[data-home-entry-actions] button').click();
  await expect(page.locator('#birth-form')).toBeVisible();
});

test('Wutong Study lists each destination once across the guide and site shell', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('zhaowu.display-language', 'zh-Hant'));
  await page.goto('/wutong-study');
  const guide = page.getByRole('main');
  await expect(guide.getByRole('heading', { level: 1 })).toHaveText('命理知識');
  await expect(guide.getByRole('link')).toHaveCount(25);
  const hrefs = await guide.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(new Set(hrefs).size).toBe(hrefs.length);
  for (const href of ['/#birth-form', '/history', '/updates']) {
    await expect(guide.locator(`a[href="${href}"]`)).toHaveCount(1);
    await expect(page.locator(`a[href="${href}"]`)).toHaveCount(1);
  }
  await expect(guide.getByRole('link', { name: '今日星象' })).toHaveCount(1);
  await expect(guide.getByRole('heading', { name: '查今日' })).toHaveCount(0);
});
