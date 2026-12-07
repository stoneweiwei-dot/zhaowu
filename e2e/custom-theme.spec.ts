import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("custom theme pickers open, apply and retain unique choices after reload", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const allowedSkins = ["pastel-koi", "southern-autumn", "pastel-koi"];
  let published = "solar-auto";
  let owner = true;
  await page.addInitScript(() => {
    localStorage.setItem("zhaowu.display-language", "zh-Hant");
    localStorage.setItem("zhaowu.intro.seen-at.public.v2", String(Date.now()));
  });
  await page.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (url.searchParams.get("view") === "site-skin") {
      return route.fulfill({ json: { skin: published, allowedSkins, settingsAvailable: true } });
    }
    if (url.pathname === "/api/owner-session") return route.fulfill({ json: { authenticated: owner } });
    if (url.pathname === "/api/owner-data" && request.method() === "POST") {
      const body = request.postDataJSON();
      if (body?.action === "site-skin.publish") {
        published = body.skin;
        return route.fulfill({ json: { ok: true, skin: published, allowedSkins: body.allowedSkins } });
      }
    }
    if (url.pathname.startsWith("/api/")) return route.fulfill({ json: { ok: true, reports: [], items: [] } });
    return route.continue();
  });

  const root = page.locator("html");
  const manager = page.locator("[data-owner-theme-skins]");
  const picker = manager.locator("[data-custom-theme-picker]");
  const customTheme = picker.getByText("自訂主題", { exact: true });
  const summer = picker.locator('[data-owner-theme-card="southern-summer"]').getByRole("button", { name: /套用|使用中/ });
  await page.goto("/account?view=themes");
  await expect(summer).toBeHidden();
  await customTheme.click();
  await expect(summer).toBeEnabled();
  const names = await manager.locator("[data-theme-name]").allTextContents();
  expect(names.length).toBeGreaterThan(50);
  expect(new Set(names.map(name => name.trim())).size).toBe(names.length);
  await summer.click();
  await expect(root).toHaveAttribute("data-zws-selection", "southern-summer");
  await expect(summer).toHaveText("使用中");
  await page.reload();
  await expect(root).toHaveAttribute("data-zws-selection", "southern-summer");
  await customTheme.click();
  await expect(summer).toHaveText("使用中");

  owner = false;
  await page.goto("/");
  const visitorPicker = page.locator("[data-visitor-theme-picker]");
  const select = visitorPicker.getByRole("combobox", { name: "主題" });
  await expect(select).toBeHidden();
  await visitorPicker.getByText("自訂主題", { exact: true }).click();
  await expect(select.locator("option")).toHaveText(["全站預設", "悉尼秋・藍山", "粉彩錦鯉"]);
  await select.selectOption("pastel-koi");
  await expect(root).toHaveAttribute("data-zws-selection", "pastel-koi");
  await page.reload();
  await expect(root).toHaveAttribute("data-zws-selection", "pastel-koi");
  await visitorPicker.getByText("自訂主題", { exact: true }).click();
  await expect(select).toHaveValue("pastel-koi");
  expect(published).toBe("southern-summer");
});
