import { expect, test } from "@playwright/test";

import ownerSession from "../api/owner-session.js";
import ownerData from "../api/owner-data.js";

test.use({ serviceWorkers: "block" });

// Vite serves static HTML for /api. Dispatch the browser's guest requests to
// the real local handlers, preserving the browser origin and response status.
test.beforeEach(async ({ page, baseURL }) => {
  const base = new URL(baseURL!);
  expect(base.hostname).toBe("127.0.0.1");
  for (const [path, handler] of [["/api/owner-session", ownerSession], ["/api/owner-data", ownerData]] as const) {
    await page.route(url => url.origin === base.origin && url.pathname === path, async route => {
      const req = route.request();
      const headers = new Headers(await req.allHeaders());
      headers.set("host", base.host);
      const res = await handler(new Request(req.url(), {
        method: req.method(), headers, body: req.postData() ?? undefined,
      }), undefined);
      await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
    });
  }
});

test.describe("Guest account isolation and API defense (Real Browser)", () => {
  test("direct URL /account as unauthenticated guest renders no owner console, tabs, or customer data", async ({ page }) => {
    const networkRequests: { url: string; method: string }[] = [];
    page.on("request", (req) => {
      networkRequests.push({ url: req.url(), method: req.method() });
    });

    await page.goto("/account", { waitUntil: "domcontentloaded" });
    // Current main AccountPage renders a protected skeleton for non-owners.
    // Assert the actual denied surface; no fake success or forced navigation.
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.locator("#zhaowu-main-content .animate-pulse")).toBeVisible();

    // 1. Verify owner console DOM markers are strictly absent
    await expect(page.locator("[data-owner-console=\"true\"]")).toHaveCount(0);
    await expect(page.locator("[data-owner-independent-console]")).toHaveCount(0);
    await expect(page.locator("nav[role=\"tablist\"]")).toHaveCount(0);
    await expect(page.locator("[data-owner-bulk-toolbar]")).toHaveCount(0);
    await expect(page.locator("[data-owner-selectable-file]")).toHaveCount(0);

    // 2. Verify no admin titles or customer report tables are visible
    await expect(page.getByText("昭梧後台", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Zhaowu console", { exact: true })).toHaveCount(0);
    await expect(page.getByText("客戶已上傳報告", { exact: true })).toHaveCount(0);
    await expect(page.getByText("所有人報告", { exact: true })).toHaveCount(0);
    await expect(page.getByText("所有人报告", { exact: true })).toHaveCount(0);
    await expect(page.getByText("All reports", { exact: true })).toHaveCount(0);

    // 3. Only the public site-skin read is allowed during page load.
    const ownerDataCalls = networkRequests.filter((r) => {
      const url = new URL(r.url);
      return url.pathname.startsWith("/api/owner-data") && !(r.method === "GET" &&
        url.pathname === "/api/owner-data" && url.search === "?view=site-skin");
    });
    expect(ownerDataCalls).toHaveLength(0);
  });

  test("browser fetch cannot read management data or trigger mutations without authentication", async ({ page }) => {
    await page.goto("/account", { waitUntil: "domcontentloaded" });

    const results = await page.evaluate(async () => {
      // 1. Check session probe
      const sessionRes = await fetch("/api/owner-session");
      const sessionBody = await sessionRes.json().catch(() => ({}));

      // 2. Attempt unauthorized report listing (read)
      const listRes = await fetch("/api/owner-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "report.list", limit: 20 }),
      });
      const listBody = await listRes.json().catch(() => ({}));

      // 3. Attempt unauthorized single report fetch (read)
      const getRes = await fetch("/api/owner-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "report.get", id: "probe-secret-id" }),
      });
      const getBody = await getRes.json().catch(() => ({}));

      // 4. Attempt unauthorized report deletion (mutation)
      const deleteRes = await fetch("/api/owner-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "report.delete", id: "probe-secret-id" }),
      });
      const deleteBody = await deleteRes.json().catch(() => ({}));

      // 5. Attempt unauthorized gallery deletion (mutation)
      const galleryRes = await fetch("/api/owner-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "gallery.delete", id: "asset-1" }),
      });
      const galleryBody = await galleryRes.json().catch(() => ({}));

      // 6. Attempt unauthorized wallpaper update (mutation)
      const wallpaperRes = await fetch("/api/owner-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "background.setWallpaper", id: "bg-1" }),
      });
      const wallpaperBody = await wallpaperRes.json().catch(() => ({}));

      return {
        session: { status: sessionRes.status, body: sessionBody },
        list: { status: listRes.status, body: listBody },
        get: { status: getRes.status, body: getBody },
        delete: { status: deleteRes.status, body: deleteBody },
        gallery: { status: galleryRes.status, body: galleryBody },
        wallpaper: { status: wallpaperRes.status, body: wallpaperBody },
      };
    });

    // Session remains guest
    expect(results.session.status).toBe(200);
    expect(results.session.body.authenticated).toBe(false);

    // Read actions rejected with 401 OWNER_REQUIRED and no data leak
    expect(results.list.status).toBe(401);
    expect(results.list.body.error).toBe("OWNER_REQUIRED");
    expect(results.list.body.items).toBeUndefined();

    expect(results.get.status).toBe(401);
    expect(results.get.body.error).toBe("OWNER_REQUIRED");
    expect(results.get.body.item).toBeUndefined();

    // Mutation actions rejected with 401 OWNER_REQUIRED and no changes triggered
    expect(results.delete.status).toBe(401);
    expect(results.delete.body.error).toBe("OWNER_REQUIRED");

    expect(results.gallery.status).toBe(401);
    expect(results.gallery.body.error).toBe("OWNER_REQUIRED");

    expect(results.wallpaper.status).toBe(401);
    expect(results.wallpaper.body.error).toBe("OWNER_REQUIRED");
  });
});
