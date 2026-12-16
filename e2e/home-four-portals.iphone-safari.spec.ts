import { expect, test, type Page } from "@playwright/test";

async function makeAppOfflineSafe(page: Page) {
  await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
}

async function dismissInstallPromptIfVisible(page: Page) {
  const button = page.getByRole("button", { name: "稍後再說", exact: true });
  if (await button.isVisible().catch(() => false)) await button.click();
}

test.describe("iPhone Safari 390px Homepage Navigation and View Switching", () => {
  test.use({
    viewport: { width: 390, height: 844 },
  });

  test("homepage renders five portal tiles, 命理知識 links to /wutong-study, and almanac CTA opens the today subview (bottom nav is display:none on v2 home) and returns home", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await dismissInstallPromptIfVisible(page);

    const tiles = page.locator(".wl-tile");
    await expect(tiles).toHaveCount(5);
    for (const tile of await tiles.all()) await expect(tile.locator("a").first()).toBeVisible();
    await expect(page.locator("[data-home-birth-entry]")).toBeVisible();

    // 命理知識 tile links to the study directory and returns home.
    const study = page.locator('.wl-tile a[href="/wutong-study"]');
    await expect(study).toBeVisible();
    await expect(study).toContainText("命理知識");
    await study.click();
    await expect(page).toHaveURL(/\/wutong-study$/);
    await expect(page.getByRole("heading", { name: "命理知識", exact: true })).toBeVisible();
    await page.goBack();
    await expect(tiles).toHaveCount(5);

    // Bottom nav is display:none on the v2 painted home
    // (home-mobile-v2.css); the visible entry is the almanac CTA.
    await expect(page.locator(".ph-bottom-nav")).toBeHidden();
    const guide = page.locator(".wl-almanac-spot__cta");
    await expect(guide).toBeVisible();
    await guide.click();
    await expect(page.locator("[data-subview-header]")).toBeVisible();
    await expect(page.locator("#home-today-guide")).toBeVisible();
    await expect(tiles).toHaveCount(0); // portal tiles hidden in dedicated view

    // Back returns to the homepage tiles.
    const backBtn = page.locator("[data-subview-back]");
    await expect(backBtn).toBeVisible();
    await backBtn.click();
    await expect(tiles).toHaveCount(5);
    await expect(page.locator('.wl-tile a[href="/wutong-study"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("direct URL hash #today opens dedicated today view immediately", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/#today", { waitUntil: "domcontentloaded" });
    await dismissInstallPromptIfVisible(page);

    await expect(page.locator("[data-subview-header]")).toBeVisible();
    await expect(page.locator("#home-today-guide")).toBeVisible();
  });

  test("direct URL hash #quiz opens dedicated quiz view immediately", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/#quiz", { waitUntil: "domcontentloaded" });
    await dismissInstallPromptIfVisible(page);

    await expect(page.locator("[data-subview-header]")).toBeVisible();
    await expect(page.locator(".zhaowu-home-fun-grid")).toBeVisible();
  });

  test("direct URL hash #notes opens dedicated notes view immediately", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/#notes", { waitUntil: "domcontentloaded" });
    await dismissInstallPromptIfVisible(page);

    await expect(page.locator("[data-subview-header]")).toBeVisible();
  });
});
