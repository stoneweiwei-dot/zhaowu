import { expect, test, type Page } from "@playwright/test";

async function makeAppOfflineSafe(page: Page) {
  await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
}

test.use({ locale: "zh-TW", serviceWorkers: "block" });

test.describe("iPhone Safari typography lock", () => {
  test("uses real Songti/PingFang font stacks on the parchment application shell", async ({ page }) => {
    await makeAppOfflineSafe(page);
    // Painted home renders only the painting at "/"; the birth form (and its
    // customer title / submit) mounts in the "form" subview via #birth-form.
    // Pin a Songti display skin: the default pastel-koi display stack is
    // Noto Sans/PingFang, and the published skin is server state, so an
    // unpinned run would assert whichever skin the server last published.
    await page.route("**/api/owner-data?view=site-skin", (route) =>
      route.fulfill({ json: { configured: true, skin: "pine-ink" } }));
    await page.addInitScript(() => {
      localStorage.setItem("zhaowu.skin.published.v1", "pine-ink");
      localStorage.setItem("zhaowu.skin.published.resolved.v1", "pine-ink");
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const painting = page.locator(".zw-painted-home");
    await expect(painting).toBeVisible();
    expect(await painting.evaluate(node => getComputedStyle(node).fontFamily)).toContain("Songti TC");
    await page.goto("/#birth-form", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-zws", "pine-ink");

    expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width);

    const shell = page.locator(".zhaowu-home-sheet-shell");
    await expect(shell).toBeVisible();
    const shellFont = await shell.evaluate((node) => getComputedStyle(node).fontFamily);
    expect(shellFont).toContain("PingFang TC");

    const title = page.locator("#zhaowu-customer-title");
    await expect(title).toBeVisible();
    const titleFont = await title.evaluate((node) => getComputedStyle(node).fontFamily);
    expect(titleFont).toContain("PingFang TC");
    const painting = page.locator(".zw-painted-home");
    await expect(painting).toBeVisible();
    expect(await painting.evaluate(node => getComputedStyle(node).fontFamily)).toContain("Songti TC");

    const submit = page.locator('#birth-form button[type="submit"]');
    await expect(submit).toBeVisible();
    const submitFont = await submit.evaluate((node) => getComputedStyle(node).fontFamily);
    expect(submitFont).toContain("PingFang TC");

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
