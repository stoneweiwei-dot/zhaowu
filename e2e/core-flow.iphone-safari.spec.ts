import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "zh-TW", serviceWorkers: "block" });

async function makeAppOfflineSafe(page: Page) {
  await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
}

async function dismissInstallPrompt(page: Page) {
  const dismiss = page.getByRole("button", { name: "稍後再說", exact: true });
  if (await dismiss.isVisible().catch(() => false)) await dismiss.click();
}

async function expectMobileViewportHealthy(page: Page) {
  expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
}

async function expectNoOverlap(page: Page, upperSelector: string, lowerSelector: string) {
  const overlaps = await page.evaluate(({ upperSelector, lowerSelector }) => {
    const upper = document.querySelector(upperSelector)?.getBoundingClientRect();
    const lower = document.querySelector(lowerSelector)?.getBoundingClientRect();
    if (!upper || !lower) return true;
    return !(upper.right <= lower.left || upper.left >= lower.right || upper.bottom <= lower.top || upper.top >= lower.bottom);
  }, { upperSelector, lowerSelector });
  expect(overlaps).toBe(false);
}

// Collapsed language switcher: toggle (aria-expanded) -> role=radio options
// (aria-checked); choosing one collapses it (src/components/language-switcher.tsx).
async function chooseLanguage(page: Page, aria: string) {
  const toggle = page.locator(".zw-langpick__toggle");
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("radio", { name: aria, exact: true }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
}
async function expectLanguageChecked(page: Page, aria: string) {
  const toggle = page.locator(".zw-langpick__toggle");
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(page.getByRole("radio", { name: aria, exact: true })).toHaveAttribute("aria-checked", "true");
  await toggle.click();
}

async function fillKnownBirthData(page: Page) {
  await page.locator("#birth-gender-unspecified").click();
  await page.locator("#birth-year").fill("1988");
  await page.locator("#birth-month").fill("10");
  await page.locator("#birth-day").fill("4");
  await page.locator("#birth-hour").fill("4");
  await page.locator("#birth-minute").fill("40");
}

test.describe("iPhone Safari core customer flow", () => {
  test("Appearance is day-only and home controls are touch-sized", async ({ page }) => {
    await makeAppOfflineSafe(page);
    // A stale night preference must not resurrect night mode or its toggle:
    // NIGHT_MODE_ENABLED is false (src/lib/brand-theme.ts).
    await page.addInitScript(() => localStorage.setItem("zhaowu.theme.v1", "night"));
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".zw-painted-home")).toBeVisible();
    await expect(page.locator(".zhaowu-header-mode-toggle")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-zw-theme", "night");
    await page.reload();
    await expect(page.locator(".zhaowu-header-mode-toggle")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-zw-theme", "night");
    // The touch-sized controls that replaced it on the painted home.
    for (const control of [page.locator(".zw-langpick__toggle"), page.locator(".wl-explore")]) {
      await expect(control).toBeVisible();
      const box = await control.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    await expectMobileViewportHealthy(page);
    await expect(page.locator(".zhaowu-dragon-guide-trigger")).toHaveCount(0);
    await page.locator(".zhaowu-site-utility-buttons > button").last().click();
    const panel = page.locator("[data-utility-panel=guide]");
    await expect(panel.locator(".zhaowu-site-utility-panel-head strong")).toBeVisible();
    await expect(panel.locator(".zw-guide-steps li")).toHaveCount(3);
    await panel.locator(".zhaowu-site-utility-panel-head button").click();
    await expect(panel).toBeHidden();
  });

  test("Home exposes device-local birth entry without a public account login", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.locator(".zw-painted-home")).toBeVisible();
    await expect(page.locator(".wl-tile")).toHaveCount(5);
    await expect(page.locator('.wl-tile a[href="/wutong-study"]')).toContainText("命理知識");
    await expect(page.locator(".ph-bottom-nav")).toHaveCount(1);
    await expect(page.locator(".ph-bottom-nav")).toBeHidden();
    await expect(page.locator("#birth-form")).toBeVisible();
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toBeVisible();
    await expect(page.locator("#analysis-question")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "登入", exact: true })).toHaveCount(0);
    await expect(page.locator("[data-owner-console-entry]")).toHaveCount(0);
    await expect(page.locator("[data-member-entry]")).toHaveAttribute("href", "/member");
    await expect(page.getByText("子時換日", { exact: true })).toHaveCount(0);
    await expect(page.getByText("套用真太陽時校正", { exact: true })).toHaveCount(0);
    await expect(page.locator("[data-specialist-link]")).toHaveCount(0);

    await expect(page.getByRole("dialog", { name: "把昭梧存到手機桌面", exact: true })).toHaveCount(0);
    const installLauncher = page.getByRole("button", { name: "存到桌面", exact: true });
    if (test.info().project.use.isMobile) {
      await expect(installLauncher).toBeVisible();
      await installLauncher.click();
      const dialog = page.getByRole("dialog", { name: "把昭梧存到手機桌面", exact: true });
      await expect(dialog).toBeVisible();
      if (test.info().project.use.browserName === "webkit") {
        await expect(dialog.getByRole("button", { name: "顯示 iPhone 保存步驟", exact: true })).toBeVisible();
      } else {
        await expect(dialog.getByRole("button", { name: "保存到手機桌面", exact: true })).toBeVisible();
      }
    } else {
      await expect(installLauncher).toHaveCount(0);
    }
    await page.locator("#birth-form").scrollIntoViewIfNeeded();
    await expect(page.locator('#birth-form button[type="submit"]')).toHaveText("生成我的命書");
    await expectMobileViewportHealthy(page);
  });

  for (const [locale, prefix, question] of [
    ["zh-Hant", "/", "這份工作我應該繼續還是離開？"],
    ["zh-Hans", "/zh-hans/", "这份工作我应该继续还是离开？"],
    ["en", "/en/", "Should I stay in this job or leave?"],
  ] as const) test(`Bundle leaves the painted homepage; offer is readable (${locale})`, async ({ page }) => {
    await page.route("**/*", route =>
      new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort(),
    );
    await page.addInitScript(language => {
      localStorage.setItem("zhaowu.display-language", language);
      localStorage.setItem("zhaowu.birth-record.v1", JSON.stringify({
        year: 1992, month: 5, day: 14, hour: 10, minute: 30, timeUnknown: false,
        gender: "unspecified", relation: "unset", ziPolicy: "midnight", useTrueSolar: true,
        city: { name: "Sydney", display: "Sydney", country: "AU", timezone: "Australia/Sydney", latitude: -33.87, longitude: 151.21 },
      }));
    }, locale);
    await page.goto(prefix, { waitUntil: "domcontentloaded" });
    await expect(page.locator(".wl-hero")).toBeVisible();
    await expect(page.getByRole("button").filter({ hasText: "A$39.90" })).toHaveCount(0);
    await page.goto(prefix + "#birth-form", { waitUntil: "domcontentloaded" });
    await dismissInstallPrompt(page);
    await page.locator("#bazi .zw-flow-next").click();
    await page.locator("#analysis-question").fill(question);
    await page.locator('[data-analysis-stage="question"] button[type="submit"]').click();

    const answer = page.locator("[data-primary-answer]");
    await expect(answer).toBeFocused();
    await expect(answer.locator("p").first()).toBeInViewport({ ratio: 0.5 });
    // Locked preview is only the two core paragraphs (result-view slice(0, 2)).
    const previewParagraphs = await answer.locator("p").count();
    expect(previewParagraphs).toBeGreaterThanOrEqual(1);
    expect(previewParagraphs).toBeLessThanOrEqual(2);
    const offer = page.locator("[data-destiny-unlock-gate]");
    await expect(offer.locator("[data-deep-reading-badge]")).toHaveCSS("position", "static");
    await expect(offer.locator("li > [aria-hidden=true]")).toHaveCount(4);
    const bundle = page.locator("[data-result-bundle-offer]");
    await expect(bundle.getByRole("button").filter({ hasText: "A$39.90" })).toBeVisible();
    expect(await offer.evaluate(el => Boolean(el.compareDocumentPosition(document.querySelector("[data-result-bundle-offer]")!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await expectMobileViewportHealthy(page);
  });

  test("Home language switching keeps birth-first controls usable", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expectLanguageChecked(page, "繁體中文");
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toBeVisible();
    await chooseLanguage(page, "English");
    await expectLanguageChecked(page, "English");
    await expect(page.getByRole("heading", { name: "Enter your birth record", exact: true })).toBeVisible();
    await expect(page.locator("#analysis-question")).toHaveCount(0);
    await expect(page.locator("#birth-year")).toBeVisible();
    await expect(page.locator("[data-specialist-link]")).toHaveCount(0);
    await chooseLanguage(page, "繁體中文");
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toBeVisible();
    await expectMobileViewportHealthy(page);
  });

  test("Saved guest birth restores the chart immediately and edits replot it", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.addInitScript(() => {
      localStorage.setItem("zhaowu.birth-record.v1", JSON.stringify({
        year: 1988, month: 10, day: 4, hour: 4, minute: 40, timeUnknown: false,
        gender: "male", relation: "unset", ziPolicy: "midnight", useTrueSolar: true,
        city: { name: "Sydney", display: "Sydney", country: "AU", timezone: "Australia/Sydney", latitude: -33.87, longitude: 151.21 },
      }));
    });
    await page.goto("/#birth-form", { waitUntil: "domcontentloaded" });

    const yearPillar = page.locator('#bazi [data-pillar="year"] strong');
    await expect(page.locator("#bazi [data-bazi-chart]")).toBeVisible();
    await expect(page.locator("#bazi [data-plain-item]")).toHaveCount(2);
    await expect(page.locator("#bazi [data-unified-birth-report]")).toHaveCount(0);
    await expect(page.locator("#bazi [data-bazi-reading-locked]")).toBeVisible();
    await expect(page.locator("#bazi [data-free-summary-lines]")).toContainText("兩段核心試讀");
    await expect(page.locator(".zhaowu-header-mode-toggle")).toHaveCount(0);
    const plainColor = await page.locator("#bazi [data-plain-item] p").first().evaluate((node) => getComputedStyle(node).color);
    expect(plainColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(plainColor).not.toBe("transparent");
    const before = await yearPillar.textContent();

    await page.getByRole("button", { name: "修改資料", exact: true }).first().click();
    await page.locator("#birth-year").fill("1989");
    await page.getByRole("button", { name: "生成我的命書", exact: true }).click();
    await expect(yearPillar).not.toHaveText(before ?? "");
    await expect(page.locator("#bazi [data-home-bazi-explanation]")).toBeVisible();
    await expectMobileViewportHealthy(page);
  });

  test("The single fixed utility dock has independent guide and music controls", async ({ page }) => {
    await makeAppOfflineSafe(page);
    // The offline server has no playlist. Provide two guest-visible tracks.
    const tracks = ["one", "two"].map(id => ({ id, name: id, url: "/audio/" + id + ".mp3", enabled: true }));
    await page.route("**/api/owner-music", route => route.fulfill({ json: { tracks, active: tracks[0] } }));
    await page.route("**/api/owner-music?stream=*", route => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.locator("[data-dragon-assistant]")).toHaveCount(0);
    const guide = page.locator("[data-site-utility-dock]");
    await expect(guide.locator(".zhaowu-site-utility-buttons > button")).toHaveCount(2);
    await expect(guide).toBeVisible();
    await expect(guide).toHaveCSS("position", "fixed");
    await expect(page.locator('[data-mobile-floating-control="music"]')).toHaveCount(0);

    const trigger = guide.locator("button[aria-controls=site-music-panel]");
    await expect(trigger).toBeVisible();
    const before = await trigger.boundingBox();
    expect(before).not.toBeNull();
    expect(before!.width).toBeGreaterThanOrEqual(44);
    expect(before!.height).toBeGreaterThanOrEqual(44);
    expect(before!.width).toBeLessThanOrEqual(72);
    expect(before!.height).toBeLessThanOrEqual(72);

    await trigger.click();
    const panel = guide.locator("[data-utility-panel=music]");
    await expect(panel).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panelBox = await panel.boundingBox();
    expect(panelBox).not.toBeNull();
    expect(panelBox!.height).toBeLessThanOrEqual(520);
    await expect(panel.locator("[data-dragon-music-controls]")).toHaveCount(1);
    await expect(panel.getByRole("button", { name: /上一首/ })).toBeVisible();
    await expect(panel.getByRole("button", { name: /下一首/ })).toBeVisible();
    await expect(panel.getByRole("button", { name: "循環播放", exact: true })).toBeVisible();
    await expect(panel.getByRole("button", { name: "隨機播放", exact: true })).toBeVisible();

    await panel.locator("header button").click();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
    await expectMobileViewportHealthy(page);
  });

  test("Login page remains reachable only for the independent owner key", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: "站主登入", exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "註冊", exact: true })).toHaveCount(0);
    await expect(page.locator('[data-owner-only-login="true"]')).toBeVisible();
    await expect(page.getByLabel("站主密碼", { exact: true })).toBeVisible();
    await expect(page.locator('#login-secret[type="password"]')).toBeVisible();
    await expect(page.getByText(/一般使用者不需要登入/)).toHaveCount(0);
    await expectMobileViewportHealthy(page);
  });

  test("Analysis form blocks incomplete birth submissions instead of failing silently", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await fillKnownBirthData(page);
    await page.locator("#birth-form").evaluate((form) => (form as HTMLFormElement).requestSubmit());
    await expect(page.locator("#birth-city-error")).toHaveText("請搜尋並選擇出生城市以確認時區。");
    const summary = page.locator("[data-birth-error-summary]");
    await expect(summary).toBeFocused();
    await summary.getByRole("button").filter({ hasText: "出生城市" }).click();
    await expect(page.locator("#birth-city")).toBeFocused();
    await expect(page.locator("#analysis-question")).toHaveCount(0);
    await expectMobileViewportHealthy(page);
  });

  test("Birth save reveals the real chart before the question, then the answer leads", async ({ page }) => {
    test.setTimeout(90_000);
    await makeAppOfflineSafe(page);
    await page.addInitScript(() => localStorage.setItem("zhaowu.report-access-sessions.v1", JSON.stringify(["cs_test_mobilecomic123456789"])));
    await page.route("**/functions/v1/stripe-checkout?**", route => route.fulfill({ json: { ok: true, paid: true, pending: false, product: "system", system: "bazi" } }));
    await page.goto("/#birth-form", { waitUntil: "domcontentloaded" });
    await dismissInstallPrompt(page);
    await fillKnownBirthData(page);

    await page.locator("#birth-city").click();
    const firstCity = page.locator('#birth-city-results [role="option"]').first();
    await expect(firstCity).toBeVisible();
    await firstCity.click();
    await page.getByRole("button", { name: "生成我的命書", exact: true }).click();

    await expect(page.locator(".zhaowu-birth-summary")).toBeVisible();
    await expect(page.locator("#bazi [data-bazi-chart]")).toBeVisible();
    await expect(page.locator("#bazi [data-pillar=year]")).toBeVisible();
    await expect(page.locator("#bazi [data-pillar=month]")).toBeVisible();
    await expect(page.locator("#bazi [data-pillar=day]")).toBeVisible();
    await expect(page.locator("#bazi [data-pillar=time]")).toBeVisible();
    await expect(page.locator("#bazi-title-01")).toContainText("我的八字命盤");
    await expect(page.locator("#bazi .zw-result-facts").first()).toContainText("月令");
    await expect(page.locator("#bazi [data-unified-birth-report]")).toBeVisible();
    const readable = await page.locator("#bazi [data-plain-item] p").first().evaluate(node => parseFloat(getComputedStyle(node).fontSize));
    expect(readable).toBeGreaterThanOrEqual(15);
    await page.locator("#bazi .zw-flow-next").click();
    await expect(page.locator("#analysis-question")).toBeVisible();
    await page.locator("#analysis-question").fill("這份工作我應該繼續還是離開？");
    await page.getByRole("button", { name: "開始分析這個問題", exact: true }).click();

    await expect(page.locator("#result")).toBeVisible();
    await expect(page.locator("[data-primary-answer]")).toBeFocused();
    const firstAnswer = page.locator("[data-primary-answer]").locator("p, strong").first();
    await expect(firstAnswer).toBeInViewport({ ratio: 0.5 });
    await expect(page.locator("[data-result-bundle-offer]")).toBeVisible();
    await expect(page.locator("[data-next-action]")).toBeVisible();
    await expect(page.locator("[data-dragon-bubble]")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "繼續問這張盤", exact: true })).toBeVisible();
    await expect(page.locator("[data-destiny-unlock-gate]")).toContainText("已解鎖");
    await expect(page.locator("[data-technical-evidence]")).not.toHaveAttribute("open", "");
    await page.getByRole("button", { name: "查看完整深批", exact: true }).click();
    const fullReport = page.locator(".zhaowu-report-continuous-sheet");
    await expect(fullReport).toBeVisible();
    await page.locator("[data-professional-report] > summary").click();
    await expect(page.locator("#focused-report-title")).toBeVisible();
    await expect(fullReport.getByRole("heading", { name: /^01\s*總體概括$/ })).toBeVisible();
    await expect(fullReport.getByRole("heading", { name: /^03\s*身體需要注意的地方$/ })).toBeVisible();
    await expect(page.locator(".zhaowu-report-narrative")).toHaveCount(0);
    const reportHeadingOrder = await fullReport.evaluate((node) => {
      const headings = Array.from(node.querySelectorAll("h4"));
      return headings.map((heading) => heading.textContent?.replace(/^\d+\s*/, "").trim());
    });
    expect(reportHeadingOrder).toContain("總體概括");
    expect(reportHeadingOrder.indexOf("總體概括")).toBeLessThan(reportHeadingOrder.indexOf("身體需要注意的地方"));
    await expect(page.locator('[data-owner-login-entry="true"]')).toHaveCount(0);
    await expect(page.locator("[data-owner-console-entry]")).toHaveCount(0);
    await expect(page.locator("[data-member-entry]")).toHaveAttribute("href", "/member");
    await expect(page.locator(".zhaowu-header-login")).toHaveCount(0);
    await expectMobileViewportHealthy(page);
  });
});
