import { checkFirstPaint } from "./shell-paint";
import { test, expect } from "@playwright/test";

const WECHAT_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.44 NetType/WIFI Language/zh_TW";

test.use({ serviceWorkers: "block" });

test("WeChat browser shows .zw-static-shell fallback when app scripts fail to load", async ({ browser }) => {
  const context = await browser.newContext({
    userAgent: WECHAT_UA,
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  const page = await context.newPage();

  await page.route(/\/(?:src\/main\.tsx|assets\/index-[^/]+\.js)(?:\?.*)?$/, (route) => route.abort());

  await page.goto("/", { waitUntil: "domcontentloaded" });

  const shell = page.locator(".zw-static-shell");
  await expect(shell).toBeVisible();
  await expect(page.locator("body")).toContainText("在瀏覽器開啟");

  await context.close();
});

test("when app scripts are allowed to load, .zw-static-shell stays hidden at first paint", async ({ page }) => {
  await checkFirstPaint(page);
  const shell = page.locator("#root > main.zw-static-shell");
  await expect(shell).toHaveCount(0, { timeout: 15_000 });
});

test("failing external script does not unhide .zw-static-shell while app loads normally", async ({ page }) => {
  await checkFirstPaint(page, true);
  const shell = page.locator("#root > main.zw-static-shell");
  await expect(page.locator("#zw-v2-title")).toBeVisible({ timeout: 15_000 });
  await expect(shell).toHaveCount(0);
});
