import { expect, test, type Page } from "@playwright/test";

async function makeAppOfflineSafe(page: Page) {
  await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
}

test.use({ locale: "zh-TW", serviceWorkers: "block" });

test.describe("iPhone Safari typography lock", () => {
  test("uses real Songti/PingFang font stacks on the parchment application shell", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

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
