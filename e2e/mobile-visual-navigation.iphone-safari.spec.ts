import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "zh-TW", serviceWorkers: "block" });

const BIRTH = {
  year: 1988,
  month: 10,
  day: 4,
  hour: 4,
  minute: 40,
  timeUnknown: false,
  gender: "male",
  relation: "unset",
  city: {
    name: "Sanming",
    country: "China",
    display: "Sanming, China",
    timezone: "Asia/Shanghai",
    latitude: 26.2639,
    longitude: 117.6389,
  },
  liveCity: null,
  ziPolicy: "midnight",
  useTrueSolar: true,
};

async function makeAppOfflineSafe(page: Page) {
  await page.route("**/rest/v1/**", (route) => route.fulfill({ status: 503, body: "offline-test" }));
}

async function dismissInstallPromptIfVisible(page: Page) {
  const button = page.getByRole("button", { name: "稍後再說", exact: true });
  if (await button.isVisible().catch(() => false)) await button.click();
}

test.describe("iPhone Safari visual and report navigation contract", () => {
  test("legacy intro force keys cannot revive an opening animation on home", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.addInitScript(() => {
      window.localStorage.setItem("zhaowu.intro.force", "1");
      window.localStorage.removeItem("zhaowu.intro.seen.r148");
    });
    await page.route("**/intro/*.mp4", (route) => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-intro-fallback]")).toHaveCount(0);
    await expect(page.locator('[data-intro-motion]')).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "錄入生辰", exact: true })).toBeVisible();
    // Owner 2026-09-30: if an opening video is showing, the guest can always skip it.
    const skip = page.locator("[data-intro-skip]");
    if (await skip.count()) {
      await skip.click();
      await expect(page.locator("[data-intro-motion]")).toHaveCount(0);
    }
  });

  test("D60 withholds interpretation until the recorded minute is confirmed", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.route("**/api/owner-session", (route) => route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ authenticated: true }),
    }));
    await page.addInitScript((birth) => {
      localStorage.setItem('zhaowu.birth-record.v1', JSON.stringify(birth));
      Object.assign(window, { Astronomy: {
        GeoVector: (body: string) => ({ body }),
        Ecliptic: () => ({ elon: 125 }),
        SiderealTime: () => 3,
      } });
    }, BIRTH);
    await page.goto('/indian-astrology');
    const precision = page.locator("#indian-precision");
    await expect(precision).toHaveValue("fifteen_minutes");
    await expect(page.locator("[data-d60-minute-gate]")).toHaveCount(0);
    await precision.selectOption("minute");
    await expect(precision).toHaveValue("minute");
    await expect(page.locator('[data-d60-minute-gate]')).toBeVisible();
    await expect(page.locator('[data-d60-confirmed-record]')).toContainText('1988-10-04 · 04:40');
    await expect(page.locator('[data-d60-confirmed-record]')).toContainText('Sanming');
    await expect(page.getByRole('button', { name: /核心慣性/ })).toHaveCount(0);
    await page.getByRole('button', { name: /我確認這是可核對到分鐘的出生時間/ }).click();
    const theme = page.getByRole('button', { name: /核心慣性/ });
    const withheld = page.locator('[data-d60-withheld]');
    await expect(theme.or(withheld)).toBeVisible({ timeout: 15_000 });
    if (await theme.count()) {
      // The first topic opens by default. Check collapse and re-open explicitly.
      await expect(theme).toHaveAttribute('aria-expanded', 'true');
      await theme.click();
      await expect(theme).toHaveAttribute('aria-expanded', 'false');
      await theme.click();
      await expect(theme).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByText(/這裡看你遇到事情時最先啟動/)).toBeVisible();
    } else {
      await expect(withheld).toContainText(/不作判定/);
    }
  });

  test("master number insight is part of the personal numerology reading", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.route("**/api/owner-session", (route) => route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ authenticated: true }),
    }));
    await page.addInitScript((birth) => {
      localStorage.setItem('zhaowu.birth-record.v1', JSON.stringify({ ...birth, year: 2000, month: 1, day: 8 }));
    }, BIRTH);
    await page.goto('/numerology');
    await expect(page.getByText(/11.*基礎數.*2|11.*基础数.*2/).first()).toBeVisible();
    await expect(page.getByText(/不是較高等級|不是较高等级/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '五项天赋', exact: true }).or(page.getByRole('heading', { name: '五項天賦', exact: true }))).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /你是少見的/ })).toHaveCount(0);
  });

  test("language controls are readable and expose the current active state", async ({ page }) => {
    test.setTimeout(60_000);
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Collapsed switcher: toggle shows the current language's short name.
    const toggle = page.locator(".zw-langpick__toggle");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveText("繁體");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator('.wl-explore')).toBeVisible();
    await expect(toggle).toHaveCSS('min-height', '44px');
    const metrics = await toggle.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        height: element.getBoundingClientRect().height,
        fontSize: parseFloat(style.fontSize),
        color: getComputedStyle(element.querySelector("span")!).color,
        backgroundColor: style.backgroundColor,
      };
    });
    expect(metrics.height).toBeGreaterThanOrEqual(44);
    expect(metrics.fontSize).toBeGreaterThanOrEqual(13);
    expect(metrics.color).toBe("rgb(52, 75, 64)");
    expect(metrics.backgroundColor).toBe("rgba(250, 246, 234, 0.79)");

    // Open the switcher: options are radios, current one aria-checked.
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const traditional = page.getByRole("radio", { name: "繁體中文", exact: true });
    await expect(traditional).toBeVisible();
    await expect(traditional).toHaveText("繁體");
    await expect(traditional).toHaveAttribute("aria-checked", "true");
    await expect(traditional).toHaveCSS("color", "rgb(255, 250, 240)");
    await expect(traditional).toHaveCSS("background-color", "rgb(32, 91, 80)");
    await expect(page.getByRole("radio", { name: "简体中文", exact: true })).toHaveCount(1);
    await expect(page.getByRole("radio", { name: "日本語", exact: true })).toHaveCount(0);

    const english = page.getByRole("radio", { name: "English", exact: true });
    await english.click();
    // Choosing collapses the switcher; the toggle now shows the English short name.
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveText("EN");
    await toggle.click();
    await expect(english).toHaveText("English");
    await expect(english).toHaveAttribute("aria-checked", "true");
    await expect(traditional).toHaveAttribute("aria-checked", "false");
    await expect(english).toHaveCSS("color", "rgb(255, 250, 240)");
    await expect(english).toHaveCSS("background-color", "rgb(32, 91, 80)");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    // Latest update now lives in the footer, below the header nav.
    const latest = page.locator("footer.zhaowu-site-footer").getByRole("link", { name: /Latest update/ });
    await expect(latest).toHaveCount(1);
    const latestBox = await latest.boundingBox();
    const navBox = await page.locator(".zhaowu-header-nav").boundingBox();
    expect(latestBox).not.toBeNull();
    expect(navBox).not.toBeNull();
    expect(latestBox!.y).toBeGreaterThanOrEqual(navBox!.y + navBox!.height);
    const englishHeroFamily = await page.locator("#zw-v2-title").evaluate((node) => getComputedStyle(node).fontFamily);
    expect(englishHeroFamily).toContain("Georgia");

    await expect(page.getByRole("radio", { name: "한국어", exact: true })).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "हिन्दी", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("latest update is a dedicated readable page in both public languages", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const latest = page.getByRole("link", { name: /最新更新/ });
    await expect(latest).toBeVisible();
    expect((await latest.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    await latest.click();
    await expect(page).toHaveURL(/\/updates$/);
    await expect(page.locator("[data-updates-page]")).toBeVisible();
    await expect(page.getByRole("heading", { name: "最新版本更新內容" })).toBeVisible();
    await expect(page.locator("[data-updates-page]")).not.toContainText(/[a-f0-9]{40}/i);

    // Collapsed switcher: open the toggle first, then choose the English radio.
    await page.locator(".zw-langpick__toggle").click();
    await page.getByRole("radio", { name: "English", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Latest release" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to home" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("homepage hides every specialist portal and delivers one integrated report", async ({ page }) => {
    await makeAppOfflineSafe(page);
    await page.addInitScript((birth) => {
      window.localStorage.setItem("zhaowu.birth-record.v1", JSON.stringify(birth));
    }, BIRTH);

    await page.goto("/#birth-form", { waitUntil: "domcontentloaded" });
    await dismissInstallPromptIfVisible(page);
    await expect(page.locator("[data-specialist-link]")).toHaveCount(0);
    await expect(page.locator("#bazi [data-plain-item]")).toHaveCount(2);
    await expect(page.locator("#bazi [data-unified-birth-report]")).toHaveCount(0);
    await expect(page.locator("#bazi [data-bazi-reading-locked]")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
