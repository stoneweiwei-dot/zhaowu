import { test, expect } from "@playwright/test";

test("brand link and language toggle accessible names contain their visible labels in all three languages", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
  await page.goto("/?zw_entry=home");

  const brand = page.locator(".wl-brand");
  await expect(brand).toBeVisible();
  const brandVisibleText = await brand.evaluate((node) => {
    const clone = node.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
    return clone.textContent?.trim() ?? "";
  });
  expect(brandVisibleText).toBe("昭 梧");
  const brandAriaLabel = await brand.getAttribute("aria-label");
  expect(brandAriaLabel).toContain(brandVisibleText);
  await expect(page.getByRole("link", { name: /昭 梧/ })).toBeVisible();

  const toggle = page.locator(".zw-langpick__toggle");
  for (const [radioName, expectedVisible, expectedPrefix] of [
    ["繁體中文", "中 / EN", "語言"],
    ["简体中文", "简体", "语言"],
    ["English", "中 / EN", "Language"],
  ] as const) {
    await toggle.click();
    await page.getByRole("radio", { name: radioName, exact: true }).click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    const visibleSpan = (await toggle.locator("span").innerText()).trim();
    expect(visibleSpan).toBe(expectedVisible);

    const ariaLabel = (await toggle.getAttribute("aria-label")) ?? "";
    expect(ariaLabel).toContain(visibleSpan);
    expect(ariaLabel).toContain(expectedPrefix);
    await expect(page.getByRole("button", { name: new RegExp(visibleSpan.replace("/", "\\/")) })).toBeVisible();
  }
});

test("homepage images including portals and HomeTree tiles carry intrinsic width and height attributes", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
  await page.goto("/?zw_entry=home");

  const study = page.locator(".zw-study");
  await study.locator("summary").click();
  await expect(study).toHaveJSProperty("open", true);
  for (const branch of await study.locator("button[aria-expanded]").all()) {
    if ((await branch.getAttribute("aria-expanded")) === "false") {
      await branch.click();
    }
  }

  const missing = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>(".zw-painted-home img"));
    return imgs
      .map((img) => ({
        src: img.getAttribute("src"),
        width: img.getAttribute("width"),
        height: img.getAttribute("height"),
      }))
      .filter((item) => !item.width || !item.height || Number(item.width) <= 0 || Number(item.height) <= 0);
  });

  expect(missing).toEqual([]);

  const portalCount = await page.locator("#wl-portals img.wl-tile-art").count();
  expect(portalCount).toBe(2);
  const treeImgCount = await page.locator(".zw-study img").count();
  expect(treeImgCount).toBe(14);

  const loadedMismatches = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("#wl-portals img, .zw-study img"));
    return imgs
      .filter((img) => img.complete && img.naturalWidth > 0)
      .map((img) => ({
        src: img.getAttribute("src"),
        attrW: Number(img.getAttribute("width")),
        attrH: Number(img.getAttribute("height")),
        natW: img.naturalWidth,
        natH: img.naturalHeight,
      }))
      .filter((item) => item.attrW !== item.natW || item.attrH !== item.natH);
  });
  expect(loadedMismatches).toEqual([]);
});
