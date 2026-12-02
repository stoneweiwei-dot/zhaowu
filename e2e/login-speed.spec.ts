import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("/login avoids redundant stats/analytics/skin requests and renders login form", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (req) => {
    urls.push(req.url());
  });

  await page.goto("/login", { waitUntil: "networkidle" });

  await expect(page.locator("#owner-account")).toBeVisible();
  await expect(page.locator("#login-secret")).toBeVisible();
  await expect(page.getByText(/站主密碼|Owner password/)).toBeVisible();

  const vercelAnalytics = urls.filter((u) => u.includes("_vercel/insights"));
  expect(vercelAnalytics).toEqual([]);

  const visitorCount = urls.filter((u) => u.includes("site_settings?key=eq.visitor_count"));
  expect(visitorCount).toEqual([]);

  const releaseHistory = urls.filter((u) => u.includes("release_history"));
  expect(releaseHistory).toEqual([]);

  const siteSkin = urls.filter((u) => u.includes("view=site-skin"));
  expect(siteSkin.length).toBeLessThanOrEqual(1);
});
