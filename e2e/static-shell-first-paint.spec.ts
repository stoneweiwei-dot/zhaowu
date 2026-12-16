import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("first paint hides .zw-static-shell while JS bundles are delayed, then hydrates homepage", async ({ page }) => {
  let releaseMain!: () => void;
  const mainStalled = new Promise<void>((resolve) => {
    releaseMain = resolve;
  });

  await page.route(/\/(?:src\/main\.tsx|assets\/index-[^/]+\.js)(?:\?.*)?$/, async (route) => {
    await mainStalled;
    await route.continue();
  });

  await page.goto("/", { waitUntil: "commit" });
  await page.waitForFunction(() => Boolean(document.querySelector("#root > main.zw-static-shell")));

  const hasJsClass = await page.evaluate(() => document.documentElement.classList.contains("js"));
  expect(hasJsClass).toBe(true);

  const shell = page.locator("#root > main.zw-static-shell");
  await expect(shell).toHaveCount(1);
  await expect(shell).toBeHidden();
  await expect(shell.locator("h1")).toBeHidden();
  const paintedStaticShell = await page.evaluate(() => new Promise<boolean>((resolve) => {
    requestAnimationFrame(() => {
      const node = document.querySelector("#root > main.zw-static-shell");
      if (!node) {
        resolve(false);
        return;
      }
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      resolve(style.display !== "none" && rect.width > 0 && rect.height > 0);
    });
  }));
  expect(paintedStaticShell).toBe(false);

  releaseMain();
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
