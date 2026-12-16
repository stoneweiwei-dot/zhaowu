import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "zh-TW", serviceWorkers: "block" });

// Aligned 2026-12-15 with the painted-home redesign (see PR description):
// - Home painting lives on .zw-stage; body background-image is "none" by
//   design (src/home-mobile-v2.css) and the masthead brand is .wl-brand.
// - Inner pages keep the theme painting on body; brand wordmark is 19px by
//   design at <=620px (src/zhaowu-design-system.css, 19px !important).
// - #daily-almanac renders only in the "today" subview and #bazi only when a
//   remembered birth record exists (src/routes/index.tsx,
//   src/components/analysis-form.tsx showQuestion).
// - Painted home carries five .wl-tile entries (incl. 命理知識 -> /wutong-study)
//   and a .ph-bottom-nav in the DOM; on the v2 home that bottom nav is
//   display:none !important (src/home-mobile-v2.css), so Today is opened via
//   the visible almanac spotlight CTA (href="#today"), not the hidden nav.
const PAPER_ROUTES = ["/", "/ziwei", "/qizheng"] as const;
async function makeAppOfflineSafe(page: Page) { await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" })); }

test.describe("iPhone Safari parchment application shell", () => {
  for (const route of PAPER_ROUTES) {
    test(`keeps wallpaper/scatter out and parchment present on ${route}`, async ({ page }) => {
      await makeAppOfflineSafe(page);
      if (route !== "/") {
        await page.route("**/api/owner-session", (request) => request.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ authenticated: true }),
        }));
      }
      await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width);
      await expect(page.locator(".zhaowu-home-sheet-shell")).toBeVisible();
      await expect(page.locator(".zhaowu-site-wallpaper")).toHaveCount(0);
      await expect(page.getByTestId("auspicious-emblem-scatter")).toHaveCount(0);
      if (route === "/") {
        await expect(page.locator(".zw-painted-home")).toBeVisible();
        await expect.poll(async () => page.locator(".zw-stage").evaluate((node) => getComputedStyle(node).backgroundImage)).not.toBe("none");
        await expect(page.locator(".wl-brand")).toBeVisible();
        await expect(page.locator(".wl-tile")).toHaveCount(5);
        await expect(page.locator('.wl-tile a[href="/wutong-study"]')).toContainText("命理知識");
        await expect(page.locator(".ph-bottom-nav")).toHaveCount(1);
        await expect(page.locator(".ph-bottom-nav")).toBeHidden();
        await expect(page.locator(".ph-bottom-nav > *")).toHaveCount(4);
      } else {
        await expect.poll(async () => page.locator("body").evaluate((node) => getComputedStyle(node).backgroundImage)).not.toBe("none");
        await expect(page.locator("header .zhaowu-brand-link")).toBeVisible();
        await expect(page.locator("header .zhaowu-brand-seal")).toBeHidden();
        await expect(page.locator("header .zhaowu-brand-name")).toBeVisible();
        const wordmarkSize = await page.locator("header .zhaowu-brand-name").evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
        expect(wordmarkSize).toBeGreaterThanOrEqual(19);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }

  test("r163 keeps an opaque client record separate from the non-empty Bazi stage", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".wl-explore")).toBeVisible();
    await page.locator(".wl-explore").click();
    // Form is its own subview: painted home unmounts, subview topbar appears.
    await expect(page.locator(".zw-painted-home")).toHaveCount(0);
    await expect(page.locator("[data-subview-header]")).toBeVisible();
    await expect(page.getByRole("button", { name: "返回主頁", exact: true })).toBeVisible();
    await expect(page.locator("#birth-form")).toBeVisible();
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toBeVisible();
    await expect(page.locator(".zhaowu-home-hero")).toHaveCount(0);
    await expect(page.locator(".zhaowu-ziwei-feature")).toHaveCount(0);
    // No remembered birth record in a fresh context: the Bazi stage is
    // conditional on one (showQuestion), so it must not render yet.
    await expect(page.locator("#bazi.zhaowu-bazi-stage")).toHaveCount(0);
    // Customer record now sits transparent on the paper sheet by design.
    await expect(page.locator("#customer-record")).toBeVisible();
    await expect(page.locator("#customer-record #bazi")).toHaveCount(0);
  });

  test("does not fetch owner wallpaper assets for application shell rendering", async ({ page }) => {
    let backgroundReads = 0;
    await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
    await page.route("**/rest/v1/background_assets?**", (route) => {
      backgroundReads += 1;
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.goto("/account", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(250);
    expect(backgroundReads).toBe(0);
  });

  for (const width of [390, 430]) {
    test(`Today Guide leads birth and chart without overlap at ${width}px`, async ({ page }) => {
      await makeAppOfflineSafe(page);
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator(".zw-painted-home")).toBeVisible();
      // Today Guide is its own subview; the bottom-nav 指引 button is hidden
      // on the v2 home, so use the visible spotlight CTA (href="#today").
      await page.locator(".wl-almanac-spot__cta").click();
      await expect(page.locator(".zw-painted-home")).toHaveCount(0);
      await expect(page.locator("[data-subview-header]")).toBeVisible();
      const almanac = page.locator("#daily-almanac");
      await expect(almanac).toBeVisible();
      await expect(page.locator(".zhaowu-question-sheet")).toHaveCount(0);
      await expect(almanac.locator("details[open]")).toHaveCount(1);
      await expect(almanac.locator("#zhaowu-today-almanac-title")).toBeVisible();
      const box = await almanac.boundingBox();
      expect(box).toBeTruthy();
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      await expect(almanac.locator(".zhaowu-today-section.is-almanac")).toBeVisible();
      await expect(almanac.locator(".zhaowu-today-section.is-wardrobe")).toBeVisible();
      await expect(almanac.locator(".zhaowu-today-section.is-spirit")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }
});
