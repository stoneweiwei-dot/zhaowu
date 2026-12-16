import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "zh-TW", serviceWorkers: "block" });

const USER = {
  id: "member-test",
  email: "member@example.test",
  user_metadata: { name: "測試會員" },
};

const SESSION = {
  access_token: "e2e-session",
  refresh_token: "e2e-refresh",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: "bearer",
  user: USER,
};

async function installStoredSession(page: Page) {
  await page.addInitScript((session) => {
    localStorage.setItem("zhaowu.supabase.session.v1", JSON.stringify(session));
  }, SESSION);
  await page.route("**/api/owner-session", route => route.fulfill({ json: { authenticated: false } }));
  await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
}

async function mobileHealthy(page: Page) {
  expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
}

test.describe("iPhone Safari member vs owner account flow", () => {
  test("a stored member session cannot unlock the independent owner console", async ({ page }) => {
    await installStoredSession(page);
    await page.goto("/account", { waitUntil: "domcontentloaded" });

    await expect(page.locator("[data-owner-independent-console]")).toHaveCount(0);
    await expect(page.locator("[data-owner-console]")).toHaveCount(0);
    await expect(page.getByText("OWNER CONSOLE", { exact: true })).toHaveCount(0);
    // Current contract (src/lib/auth/provider.tsx + src/routes/account.tsx):
    // a stored member session is not restored (owner cookie only) and a
    // non-owner on /account gets the loading skeleton in place, no console
    // and no redirect home. Skeleton visibility is asserted, not assumed.
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.locator("#zhaowu-main-content .animate-pulse")).toHaveCount(1);
    await expect(page.locator("#zhaowu-main-content .animate-pulse")).toBeVisible();
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toHaveCount(0);
    await mobileHealthy(page);
  });

  test("a stored member session still leaves the public home birth form available", async ({ page }) => {
    await installStoredSession(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Painted home: birth desk is inline below the tiles, form subview is
    // one tap away; the member session must not block either.
    await expect(page.locator(".zw-painted-home")).toBeVisible();
    await expect(page.locator(".wl-tile")).toHaveCount(5);
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toBeVisible();
    await expect(page.locator("#birth-form")).toBeVisible();
    await mobileHealthy(page);
  });
});
