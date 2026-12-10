import { expect, test } from "@playwright/test";

test("the six-realms result uses one visible heading without dropping the art", async ({ page }) => {
  await page.goto("/en/quiz/six-realms");
  for (let question = 0; question < 6; question += 1) {
    await page.getByRole("button", { name: /^A(?:\s|[A-Z])/ }).first().click();
    await page.getByRole("button", { name: question === 5 ? "See result" : "Next question", exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: "A · Heaven-realm habit", exact: true })).toHaveCount(1);
  await expect(page.locator("[data-quiz-realm-emblem] svg")).toBeVisible();
});

for (const [path, language, deploymentLabel, historicLabel] of [
  ["/", "zh-Hant", "目前部署", "正式版本序號"],
  ["/zh-hans/", "zh-Hans", "当前部署", "正式版本序号"],
  ["/en/", "en", "Current deployment", "Numbered release"],
] as const) {
  test(`visible footer identifies current deployment and distinct numbered release on ${path}`, async ({ page }) => {
    await page.addInitScript((selectedLanguage) => {
      localStorage.setItem("zhaowu.display-language", selectedLanguage);
    }, language);
    await page.route(/\/rest\/v1\/(release_history|site_settings)\?/, (route) => {
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, OPTIONS",
        "access-control-allow-headers": "apikey, authorization, content-type",
      };
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      const json = new URL(route.request().url()).pathname.endsWith("/release_history")
        ? [{ version: "ZW-WEB-r168", update_number: 168, published_at: "2026-10-01T00:00:00Z", notes: [] }]
        : [];
      return route.fulfill({ json, headers });
    });
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const build = await page.evaluate(async () => (await fetch("/release.json")).json());
    const footer = page.locator("[data-footer-release-status]");
    const current = footer.locator("[data-site-release]");
    const historic = footer.locator("[data-site-numbered-release]");
    await expect(current).toBeVisible();
    await expect(current).toHaveAttribute("data-site-release", build.release);
    await expect(current).toContainText(deploymentLabel);
    await expect(historic).toBeVisible();
    await expect(historic).toContainText(`${historicLabel} · ZW-WEB-r168`);
    await expect(page.locator("[data-site-release]")).toHaveCount(1);
    const bounds = await footer.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
  });
}

test("English serial static HTML no longer says the title is undecided", async ({ request }) => {
  const response = await request.get("/en/serial/vol1/");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toMatch(/<title>ZHAOWU Serial · Volume 1 \| ZHAOWU<\/title>/);
  expect(html).not.toMatch(/title to be decided|The title is not yet decided/i);
  expect(html).toContain("A$9.90");
});

test("the almanac spotlight opens the actual almanac", async ({ page }) => {
  await page.goto("/");
  await page.locator('#wl-almanac-spot a[href="#today"]').click();
  await expect(page.locator("#home-today-guide")).toBeVisible();
});
