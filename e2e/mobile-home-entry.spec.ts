import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

for (const { path, language, primary, sample, prices } of [
  { path: "/", language: "zh-Hant", primary: "開始免費排盤", sample: "深度解讀", prices: "命書價目" },
  { path: "/zh-hans/", language: "zh-Hans", primary: "开始免费排盘", sample: "深度解读", prices: "命书价目" },
  { path: "/en/", language: "en", primary: "Start free chart", sample: "In-depth reading", prices: "Report prices" },
]) {
  test(`${language}: primary homepage CTA focuses the free year field directly`, async ({ page }) => {
    await page.addInitScript((locale) => {
      localStorage.setItem("zhaowu.display-language", locale);
    }, language);
    await page.goto(`${path}?zw_entry=home`);
    const hero = page.locator("[data-home-entry-actions]");
    const cta = hero.getByRole("button", { name: primary });
    await expect(cta).toBeInViewport();
    await expect(hero.locator("a")).toHaveCount(0);
    const portals = page.locator("#wl-portals");
    await expect(portals.getByRole("link", { name: new RegExp(sample) })).toHaveAttribute("href", /\/sample-report\/?$/);
    await expect(portals.getByRole("link", { name: new RegExp(prices) })).toHaveAttribute("href", /\/pricing\/?$/);
    await cta.click();
    await expect(page).toHaveURL(/#birth-form$/);
    await expect(page.locator("#birth-year")).toBeFocused();
    await expect(page.locator("#birth-year")).toBeInViewport();
  });
}
