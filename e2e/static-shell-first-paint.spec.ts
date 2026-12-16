import { checkFirstPaint } from "./shell-paint";
import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("first paint hides .zw-static-shell while JS bundles are delayed, then hydrates homepage", async ({ page }) => {
  await checkFirstPaint(page);
  const shell = page.locator("#root > main.zw-static-shell");
  await expect(page.locator("#zw-v2-title")).toBeVisible({ timeout: 15_000 });
  await expect(shell).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test(".zw-static-shell remains visible with the static H1", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const hasJsClass = await page.evaluate(() => document.documentElement.classList.contains("js"));
    expect(hasJsClass).toBe(false);

    const shell = page.locator("#root > main.zw-static-shell");
    await expect(shell).toBeVisible();
    await expect(shell.locator("h1")).toBeVisible();
    await expect(shell.locator("h1")).toHaveText("昭梧｜昭於未見，梧於有歸");
  });
});
