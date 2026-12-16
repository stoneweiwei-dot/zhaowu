import { expect, test, type Page } from "@playwright/test";

async function isolate(page: Page, language = "zh-Hant") {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(locale => {
    localStorage.setItem("zhaowu.display-language", locale);
    localStorage.setItem("zhaowu.intro.seen.public.v1", "1");
  }, language);
  await page.route("**/api/owner-session", route => route.fulfill({ json: { authenticated: false } }));
  await page.route("**/rest/v1/**", route => route.fulfill({ status: 503, body: "offline-test" }));
  await page.route(/ipwho\.is|open-meteo\.com|nominatim|geocoding/, route => route.abort());
}

async function openBirthForm(page: Page) {
  await page.goto("/#birth-form", { waitUntil: "domcontentloaded" });
  for (const [field, value] of Object.entries({ year: "1995", month: "6", day: "15" })) {
    await page.locator(`#birth-${field}`).fill(value);
  }
  await page.locator("#time-unknown").check();
  await page.locator("#birth-gender-unspecified").click();
}

test("390px guest chart shows four columns, both free items and the existing unlock", async ({ page }) => {
  await isolate(page);
  await openBirthForm(page);
  await page.locator("#birth-city").fill("台北");
  await expect(page.locator("#birth-city-results [role=option]").first()).toBeVisible();
  await page.locator("#birth-city-results [role=option]").first().click();
  await expect(page.locator("[data-city-confirmed]")).toContainText("臺北");

  await page.getByRole("button", { name: "生成我的命書", exact: true }).click();
  await expect(page.locator("#bazi")).toBeVisible();
  await expect(page.getByRole("alert", { name: /請從搜尋結果/ })).toHaveCount(0);

  await test.info().attach("390px generated chart", { body: await page.locator('[data-result-section="01"]').screenshot(), contentType: "image/png" });
  const board = page.locator('[data-result-section="01"] [data-bazi-chart]');
  await expect(board.locator("[data-pillar]")).toHaveCount(4);
  const columns = await board.locator("[data-pillar]").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
  expect(new Set(columns).size).toBe(1);
  await expect(board.locator('[data-pillar="time"] [data-element]')).toHaveCount(0);
  await expect(page.locator("#bazi [data-plain-item]")).toHaveCount(2);
  await expect(page.locator("#bazi [data-unified-birth-report]")).toHaveCount(0);
  const paywall = page.locator("#bazi [data-bazi-reading-locked]");
  await expect(paywall).toBeVisible();
  await expect(paywall.locator("[data-paywall-teaser] li strong")).toHaveText(["完整命書", "專業詳解"]);
  await expect(page.locator("#bazi [data-free-atlas-symbol] summary img").first()).toBeVisible();
  await page.locator('[data-result-section="06"] a[href="#bazi-reading"]').click();
  await expect(page.locator("[data-bazi-reading-locked]")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test.describe("offline atlas", () => {
  test.use({ serviceWorkers: "block" });

  test("a restored standard-time record labels the location fallback", async ({ page }) => {
    await isolate(page);
    await page.addInitScript(() => localStorage.setItem("zhaowu.birth-record.v1", JSON.stringify({
      year: 1995, month: 6, day: 15, hour: 12, minute: 0, timeUnknown: true, gender: "unspecified", relation: "unset",
      city: { name: "未提供出生地", display: "地點未確認", country: "", latitude: 39.9042, longitude: 120, timezone: "Asia/Shanghai", standardTimeFallback: true },
    })));
    const failedArt = page.waitForRequest("**/report-visuals/atlas/**");
    await page.route("**/report-visuals/atlas/**", route => route.fulfill({ status: 404, body: "" }));
    await page.goto("/#birth-form");
    const card = page.locator("[data-free-atlas-symbol]").first();
    await card.locator("summary").scrollIntoViewIfNeeded();
    await failedArt;
    await expect(card.locator(".is-fallback")).toHaveCount(1);
    await expect(card.locator(".is-fallback img")).toHaveAttribute("src", /\/report-visuals\/characters\//);
    await card.locator("summary").click();
    await expect(card.locator(".zw-free-atlas__words p").first()).toBeVisible();
    await expect(page.locator('[data-result-section="01"] [data-location-fallback]')).toContainText("未校正真太陽時");
  });
});

test("public navigation uses local reports while account remains owner-only", async ({ page }) => {
  await isolate(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: "登入", exact: true })).toHaveCount(0);
  await expect(page.locator('.ph-bottom-nav a[href="/history"]')).toContainText("我的");
  await expect(page.getByText(/無需註冊，報告會加密保存在這台裝置的瀏覽器/)).toHaveCount(1);

  await page.goto("/account", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "站主登入", exact: true })).toBeVisible();
});

for (const [locale, prefix, fullName, detailsName] of [
  ["zh-Hant", "/", /^完整命書/, /^專業詳解/],
  ["zh-Hans", "/zh-hans/", /^完整命书/, /^专业详解/],
  ["en", "/en/", /^Full Destiny Book/, /^Professional Details/],
] as const) test("the paid Destiny Book keeps two complete reading views: " + locale, async ({ page }) => {
  await page.route("**/*", route => {
    const { hostname } = new URL(route.request().url());
    return hostname === "127.0.0.1" || hostname === "localhost" ? route.continue() : route.abort();
  });
  await isolate(page, locale);
  await page.addInitScript(() => {
    if (!["127.0.0.1", "localhost"].includes(location.hostname)) return;
    const sessionId = "cs_test_mobilecomic123456789";
    localStorage.setItem("zhaowu.report-access-sessions.v1", JSON.stringify([sessionId]));
    localStorage.setItem("zhaowu.birth-record.v1", JSON.stringify({
      year: 1992, month: 5, day: 14, hour: 10, minute: 30, timeUnknown: false,
      gender: "unspecified", relation: "unset", ziPolicy: "midnight", useTrueSolar: true,
      city: { name: "Sydney", display: "Sydney", country: "AU", timezone: "Australia/Sydney", latitude: -33.87, longitude: 151.21 },
    }));

    // Local browser fixture only. This never contacts Stripe or grants real access.
    const realFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, location.href);
      if (url.pathname.endsWith("/functions/v1/stripe-checkout")) {
        if (url.searchParams.get("session_id") !== sessionId) return Response.json({ paid: false });
        sessionStorage.setItem("paid-reading-test-verified", "1");
        return Response.json({ paid: true, product: "system", system: "bazi", live: true });
      }
      if (url.pathname.endsWith("/functions/v1/promo-code")) return Response.json({ paid: false });
      return realFetch(input, init);
    };
  });
  await page.goto(prefix + "#birth-form", { waitUntil: "domcontentloaded" });

  const report = page.locator("[data-unified-birth-report]");
  const book = report.locator('[data-report-mode="formal"]');
  await expect(book.locator('[data-plain-item="inner"]')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("paid-reading-test-verified"))).toBe("1");
  await expect(report.locator(".zhaowu-report-mode-switch button")).toHaveCount(2);
  const full = report.getByRole("button", { name: fullName });
  const professional = report.getByRole("button", { name: detailsName });
  await expect(full).toHaveAttribute("aria-pressed", "true");
  const images = book.locator("[data-comic-scene] img");
  await expect(images).toHaveCount(6);
  const imageUrls = await images.evaluateAll(nodes => nodes.map(node => node.getAttribute("src")));
  expect(imageUrls).toEqual(Array.from({ length: 6 }, (_, index) => `/comic/story-v2/scene-${index + 1}.webp`));
  for (const key of ["helps", "drains", "inner"]) {
    await expect(book.locator(`[data-plain-item="${key}"]`)).toHaveCount(1);
  }
  const reading = await book.locator("article p").allTextContents();

  await professional.focus();
  await page.keyboard.press("Enter");
  await expect(professional).toHaveAttribute("aria-pressed", "true");
  await expect(book).toHaveCount(0);
  await expect(report.locator("[data-bazi-terms] dt")).toHaveCount(5);
  const specialistLinks = report.locator("[data-specialist-node] a");
  await expect(specialistLinks).toHaveCount(6);
  expect(new Set(await specialistLinks.evaluateAll(nodes => nodes.map(node => node.getAttribute("href")))).size).toBe(6);
  const summaries = await report.locator("[data-specialist-node] p").allTextContents();
  expect(summaries.some(summary => reading.some(paragraph => paragraph.includes(summary)))).toBe(false);
  await full.click();
  await expect(book.locator("[data-comic-scene]")).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

for (const [locale, heading, generate] of [
  ["zh-Hans", "我的八字命盘", "生成我的命书"],
  ["en", "My BaZi chart", "Generate my Destiny Book"],
]) {
  test("mobile chart and free readings in " + locale, async ({ page }) => {
    await isolate(page, locale);
    await openBirthForm(page);
    await page.locator("#birth-city").click();
    await page.locator("#birth-city-results [role=option]").first().click();
    await page.getByRole("button", { name: generate, exact: true }).click();
    await expect(page.locator("#bazi-title-01")).toContainText(heading);
    await expect(page.locator("#bazi [data-plain-item]")).toHaveCount(2);
    await expect(page.locator("#bazi [data-unified-birth-report]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
}
