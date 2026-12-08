import { test, expect, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

async function openZodiacPlate(page: Page) {
  await page.goto('/mythic-atlas#guaili-zodiac');
  const section = page.locator('#guaili-zodiac');
  await section.locator('summary').first().click();
  const trigger = section.locator('img[data-full-src^="/mythic-atlas/zodiac/"]').first();
  await trigger.click();
  const dialog = page.locator('dialog.reading-image-lightbox[open]');
  await expect(dialog).toBeVisible();
  return { trigger, dialog, image: dialog.locator('img'), close: dialog.locator('.reading-image-close') };
}

test('original artwork opens in place and can be closed without losing the page', async ({ page }) => {
  const { trigger, dialog, image, close } = await openZodiacPlate(page);
  await expect(image).toHaveAttribute('src', /\/mythic-atlas\/zodiac\//);
  await expect(close).toBeInViewport();
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(/mythic-atlas#guaili-zodiac/);
  await trigger.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.locator('#paintings .hq-full-plate').click();
  await expect(dialog).toBeVisible();
  await image.click();
  await expect(dialog).toBeHidden();
});

test('whole artwork and controls fit at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const { image, close } = await openZodiacPlate(page);
  await expect(image).toHaveCSS('object-fit', 'contain');
  expect(await image.boundingBox()).toEqual({ x: 0, y: 0, width: 320, height: 700 });
  const box = (await close.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});

test('a failed original image falls back to the thumbnail and can still be closed', async ({ page }) => {
  await page.route('**/mythic-atlas/zodiac/*.png', route => route.fulfill({ status: 404, body: 'Not found' }));
  const { trigger, dialog, image } = await openZodiacPlate(page);
  await expect(image).toHaveAttribute('src', /\.webp$/);
  await image.evaluate(img => (img as HTMLImageElement).decode());
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Tab and Shift+Tab stay trapped inside the open image viewer', async ({ page }) => {
  const { close } = await openZodiacPlate(page);
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
});

test('fullscreen zoom keeps a visible close control', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { trigger, dialog, image, close } = await openZodiacPlate(page);
  const bounds = (await image.boundingBox())!;
  expect(Math.round(bounds.width)).toBe(390);
  expect(Math.round(bounds.height)).toBe(844);
  expect(bounds.x).toBe(0);
  expect(bounds.y).toBe(0);
  await image.dblclick();
  await expect.poll(async () => (await image.boundingBox())?.width).toBe(780);
  await expect(close).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
