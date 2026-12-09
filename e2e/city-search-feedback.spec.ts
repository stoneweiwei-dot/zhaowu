import { expect, test } from "@playwright/test";

test("city searches wait before announcing no matches, while local results still appear", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
  await page.route("https://geocoding-api.open-meteo.com/**", route => route.fulfill({ json: { results: [] } }));
  await page.route("https://photon.komoot.io/**", route => route.fulfill({ json: { features: [] } }));
  await page.goto("/#birth-form", { waitUntil: "domcontentloaded" });

  const city = page.locator("#birth-city");
  const picker = page.locator("[data-city-picker]").filter({ has: city });
  const noMatch = picker.getByText(/暫時沒有找到/);
  const searching = picker.getByText("正在搜尋地點…");
  await expect(city).toBeVisible();

  // Pause time before input so the browser cannot race through the debounce.
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1_000);
  await city.fill("zznonexistentplace");
  await expect(searching).toBeVisible();
  await expect(noMatch).toHaveCount(0);
  await page.clock.runFor(319);
  await expect(noMatch).toHaveCount(0);
  // Let the search itself settle too, including any simulated upstream timeout.
  await page.clock.runFor(2_000);
  await expect(noMatch).toBeVisible();
  await expect(searching).toHaveCount(0);

  await city.fill("台北");
  await expect(noMatch).toHaveCount(0);
  await page.clock.runFor(400);
  await expect(picker.getByRole("option").filter({ hasText: /臺北|台北/ }).first()).toBeVisible();
  await expect(noMatch).toHaveCount(0);
});
