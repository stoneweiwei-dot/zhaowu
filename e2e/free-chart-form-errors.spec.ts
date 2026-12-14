import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

const locales = [
  { path: "/en/", title: "Please check 6 fields before continuing:", button: "Generate my Destiny Book", noMatch: "try its English name or a nearby town" },
  { path: "/", title: "請先修正以下 6 項資料再繼續排盤：", button: "生成我的命書", noMatch: "若找不到，請試試英文地名或附近城鎮。" },
  { path: "/zh-hans/", title: "请先修正以下 6 项资料再继续排盘：", button: "生成", noMatch: "若找不到，请试试英文地名或附近城镇。" },
];

for (const { path, title, button, noMatch } of locales) {
  test(`empty chart submission shows linked errors in ${path}`, async ({ page }) => {
    await page.addInitScript(({ path }) => {
      localStorage.setItem("zhaowu.display-language", path === "/en/" ? "en" : path === "/zh-hans/" ? "zh-Hans" : "zh-Hant");
    }, { path });
    await page.goto(`${path}?zw_entry=chart#birth-form`);
    const form = page.locator("#birth-form");
    const submit = form.locator('[data-analysis-stage="birth"] button[type="submit"]');
    const summary = form.locator("[data-birth-error-summary][role=alert]");
    await expect(submit).toContainText(button);
    await expect(summary).toHaveCount(0);
    await submit.click();
    await expect(summary).toBeFocused();
    await expect(summary.locator(".zhaowu-error-summary__title")).toHaveText(title);
    await expect(summary.locator("li")).toHaveCount(6);
    for (const id of ["birth-year", "birth-month", "birth-day", "birth-gender-first", "birth-hour", "time-unknown", "birth-city"]) {
      const field = form.locator(`#${id}`);
      await expect(field).toHaveAttribute("aria-invalid", "true");
      const error = id === "time-unknown" ? "birth-hour-error" : `${id}-error`;
      await expect(field).toHaveAttribute("aria-describedby", new RegExp(error));
      await expect(form.locator(`#${error}`)).toBeVisible();
    }

    await summary.getByRole("button").last().click();
    const city = form.locator("#birth-city");
    await expect(city).toBeFocused();
    await city.fill("zzzznonexistentcityzzzz");
    await submit.click();
    await expect(summary).toContainText(noMatch);
    await expect(form.locator("#birth-city-error")).toContainText(noMatch);

    await form.locator("#birth-year").fill("1990");
    await form.locator("#birth-month").fill("2");
    await form.locator("#birth-day").fill("30");
    await expect(form.locator("#birth-day")).toHaveAttribute("aria-invalid", "true");
    await form.locator("#birth-day").fill("28");
    await expect(form.locator("#birth-day")).not.toHaveAttribute("aria-invalid", "true");
    await form.locator("#birth-gender-first").click();
    await form.locator("#time-unknown").check();
    await expect(form.locator("#birth-hour")).toBeDisabled();
    await expect(form.locator("#time-unknown")).toHaveAttribute("aria-describedby", "time-importance");
    await expect(summary.locator("li")).toHaveCount(1);
    await city.fill("Sydney");
    await city.press("Tab");
    await expect(form.locator("[data-city-confirmed]")).toContainText("Australia/Sydney");
    await expect(city).not.toHaveAttribute("aria-invalid", "true");
    await expect(summary).toHaveCount(0);
    await submit.click();
    await expect(form.locator(".zhaowu-birth-summary")).toBeVisible();
  });
}
