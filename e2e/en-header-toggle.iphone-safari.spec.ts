import { expect, test } from "@playwright/test";

// NIGHT_MODE_ENABLED=false (src/lib/brand-theme.ts): the Day/Night toggle is not
// mounted at all. Assert its absence plus the surviving header control (the
// collapsed language switcher) fitting each width without horizontal overflow.
for (const width of [360, 390, 430]) {
  test(`English header has no Day/Night toggle and does not overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
    await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "en"));
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.locator(".zhaowu-header-mode-toggle")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Switch to day mode", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Switch to night mode", exact: true })).toHaveCount(0);

    // The remaining header control must be visible, unclipped, and inside the viewport.
    const languageToggle = page.locator(".zw-langpick__toggle");
    await expect(languageToggle).toBeVisible();
    await expect(languageToggle).toHaveText("EN");
    const box = await languageToggle.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    const m = await languageToggle.evaluate((n) => ({ scroll: n.scrollWidth, client: n.clientWidth }));
    expect(m.scroll, "language toggle scrollWidth").toBeLessThanOrEqual(m.client + 1);

    await expect(page.locator("#zw-v2-title")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
}
