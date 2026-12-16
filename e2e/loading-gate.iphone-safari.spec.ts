import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "zh-TW" });

// A shell self-repair reload can legitimately interrupt a navigation; retry once on that
// specific error so the test asserts the static login contract, not reload timing.
async function gotoSettled(page: Page, url: string) {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
  } catch (error) {
    if (!/interrupted by another navigation/i.test(String(error))) throw error;
    await page.waitForLoadState("load");
    await page.goto(url, { waitUntil: "domcontentloaded" });
  }
}

const GLOBAL_GATE =
  '[role="status"][aria-label*="昭梧"], [role="status"][aria-label*="Zhaowu"]';

test.describe("iPhone Safari static login surface", () => {
  test("home never mounts the retired global intro", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("zhaowu.intro.force", "1");
      window.localStorage.removeItem("zhaowu.intro.seen.r148");
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(GLOBAL_GATE)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toBeVisible();
    expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("login is a static surface with no animation, and stays static across route navigation", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.locator(GLOBAL_GATE)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "站主登入", exact: true })).toBeVisible();

    // Current design: a static backdrop image, no login animation or sound/skip controls.
    const media = page.locator(".stone-login-stage-media");
    await expect(media).toBeVisible();
    await expect(media).toHaveAttribute("src", /\.(?:webp|png|jpe?g|svg)(?:\?.*)?$/);
    await expect(page.locator("[data-login-animation]")).toHaveCount(0);
    await expect(page.locator("[data-login-animation-skip]")).toHaveCount(0);
    await expect(page.locator("[data-login-stage-static]")).toHaveCount(0);
    await expect(page.locator(".stone-login-sound")).toHaveCount(0);

    await page.goto("/updates", { waitUntil: "domcontentloaded" });
    // main.tsx may self-heal the shell (controllerchange reload / release-param replace)
    // right after domcontentloaded; let /updates fully settle before navigating again.
    await expect(page.locator("[data-updates-page]")).toBeVisible();
    await page.waitForLoadState("load");
    await expect(page.locator("[data-login-animation]")).toHaveCount(0);

    await gotoSettled(page, "/login");
    await expect(page.getByRole("heading", { name: "站主登入", exact: true })).toBeVisible();
    await expect(page.locator(".stone-login-stage-media")).toBeVisible();
    await expect(page.locator("[data-login-animation]")).toHaveCount(0);
    await expect(page.locator(".stone-login-sound")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
