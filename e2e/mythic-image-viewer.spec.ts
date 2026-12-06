import { test, expect } from '@playwright/test';

// Allow route interception to simulate unavailable images consistently.
test.use({ serviceWorkers: 'block' });

test('original artwork opens in place and can be closed without losing the page', async ({ page }) => {
  await page.goto('/mythic-atlas#guaili-zodiac');
  const section = page.locator('#guaili-zodiac');
  await section.locator('summary').first().click();
  const link = section.locator('a[href^="/mythic-atlas/zodiac/"]').first();
  await link.click();
  const dialog = page.locator('dialog.hq-image-viewer[open]');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('img')).toHaveAttribute('src', /\/mythic-atlas\/zodiac\//);
  const close = dialog.locator('.hq-image-viewer-close');
  await expect(close).toBeInViewport();
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
  await expect(page).toHaveURL(/mythic-atlas#guaili-zodiac/);
  await link.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
  await page.locator('#paintings .hq-full-plate').click();
  await expect(page.locator('dialog.hq-image-viewer[open]')).toBeVisible();
  const backdropDialog = page.locator('dialog.hq-image-viewer[open]');
  await backdropDialog.evaluate((node) => node.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await expect(page.locator('dialog.hq-image-viewer[open]')).toHaveCount(0);
});

test('whole artwork and controls fit at 320px', async ({ page }) => {
  await page.goto('/mythic-atlas#guaili-zodiac');
  const section = page.locator('#guaili-zodiac');
  await section.locator('summary').first().click();
  // Expand at the configured viewport, then test the viewer at 320px.
  await page.setViewportSize({ width: 320, height: 700 });
  const link = section.locator('a[href^="/mythic-atlas/zodiac/"]').first();
  await link.click();
  const dialog = page.locator('dialog.hq-image-viewer[open]');
  const img = dialog.locator('img');
  await expect(img).toBeVisible();
  const rect = await img.boundingBox();
  expect(rect).not.toBeNull();
  expect(rect!.x).toBeGreaterThanOrEqual(0);
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(700);
  for (const control of await dialog.locator('button, a').all()) {
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  }
  await dialog.locator('.hq-image-viewer-close').click();
  await expect(link).toBeFocused();
});

test('a failed original image leaves an accessible way back', async ({ page }) => {
  await page.route('**/mythic-atlas/zodiac/*.png', route => route.fulfill({ status: 404, body: 'Not found' }));
  await page.goto('/mythic-atlas#guaili-zodiac');
  const section = page.locator('#guaili-zodiac');
  await section.locator('summary').first().click();
  const link = section.locator('a[href^="/mythic-atlas/zodiac/"]').first();
  await link.click();
  const dialog = page.locator('dialog.hq-image-viewer[open]');
  await expect(dialog.getByRole('status')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
});

test('Tab and Shift+Tab stay trapped inside the open image viewer', async ({ page }) => {
  await page.goto('/mythic-atlas#guaili-zodiac');
  const section = page.locator('#guaili-zodiac');
  await section.locator('summary').first().click();
  const link = section.locator('a[href^="/mythic-atlas/zodiac/"]').first();
  await link.click();

  const dialog = page.locator('dialog.hq-image-viewer[open]');
  await expect(dialog).toBeVisible();
  const close = dialog.locator('.hq-image-viewer-close');
  const original = dialog.locator('.hq-image-viewer-original');
  await expect(close).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(original).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(original).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();

  const insideDialog = await dialog.evaluate((node) => node.contains(document.activeElement));
  expect(insideDialog).toBe(true);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
});

test('fullscreen view keeps a visible close control and can be exited', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mythic-atlas#guaili-zodiac');
  const section = page.locator('#guaili-zodiac');
  await section.locator('summary').first().click();
  const link = section.locator('a[href^="/mythic-atlas/zodiac/"]').first();
  await link.click();
  const dialog = page.locator('dialog.hq-image-viewer[open]');
  await expect(dialog).toBeVisible();
  const original = dialog.locator('.hq-image-viewer-original');
  await expect(original).toBeVisible();
  const pageUrl = page.url();
  await original.click();
  await expect(dialog).toHaveAttribute('data-fullscreen', 'true');
  await expect(page).toHaveURL(pageUrl);
  const close = dialog.locator('.hq-image-viewer-close');
  await expect(close).toBeVisible();
  await expect(close).toBeInViewport();
  const box = await close.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: '/workspace/codex-logs/lightbox-fullscreen-20261206/iphone-390-fullscreen-close.png', fullPage: false });
  await dialog.locator('img').click();
  await expect(dialog).not.toHaveAttribute('data-fullscreen', 'true');
  await expect(dialog).toBeVisible();
  await original.click();
  await expect(dialog).toHaveAttribute('data-fullscreen', 'true');
  await page.goBack();
  await expect(dialog).not.toHaveAttribute('data-fullscreen', 'true');
  await expect(dialog).toBeVisible();
  await close.click();
  await expect(dialog).toBeHidden();
  await link.click();
  await dialog.locator('.hq-image-viewer-original').click();
  await expect(dialog).toHaveAttribute('data-fullscreen', 'true');
  await page.screenshot({ path: '/workspace/codex-logs/lightbox-fullscreen-20261206/iphone-390-fullscreen-before-esc.png', fullPage: false });
  await page.keyboard.press('Escape');
  await expect(dialog).not.toHaveAttribute('data-fullscreen', 'true');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
});
