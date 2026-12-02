import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, locale: "zh-TW", serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("zhaowu.display-language", "zh-Hant");
  });
  await page.route("**/api/owner-data?view=site-skin", (route) =>
    route.fulfill({ json: { configured: true, skin: "solar-minor-snow" } }),
  );
});

test("utility dock stays fixed inside the 390x844 viewport at top and bottom scroll", async ({ page }) => {
  await page.goto("/?zw_entry=home", { waitUntil: "networkidle" });
  const dock = page.locator(".zhaowu-site-utility-dock");
  const buttons = dock.locator(".zhaowu-site-utility-buttons > button");
  const shell = page.locator(".zhaowu-home-sheet-shell");

  await expect(dock).toHaveCSS("position", "fixed");
  await expect(buttons).toHaveCount(2);

  const assertButtonsInViewport = async () => {
    const rects = await buttons.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return { x: r.x, y: r.y, width: r.width, height: r.height, borderRadius: style.borderRadius };
      }),
    );
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(390);
      expect(r.y + r.height).toBeLessThanOrEqual(844);
      expect(r.borderRadius).not.toBe("0px");
    }
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
  };

  // Top (scrollY = 0)
  await assertButtonsInViewport();

  // Bottom
  await shell.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: "instant" }));
  await expect.poll(() =>
    shell.evaluate((el) => Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop)),
  ).toBeLessThanOrEqual(1);
  await assertButtonsInViewport();

  // Opening guide panel keeps it above the buttons without covering them
  await buttons.nth(1).click();
  const guidePanel = dock.locator('[data-utility-panel="guide"]');
  await expect(guidePanel).toBeVisible();
  const panelBox = await guidePanel.boundingBox();
  const firstBtnBox = await buttons.first().boundingBox();
  expect(panelBox).not.toBeNull();
  expect(firstBtnBox).not.toBeNull();
  expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(firstBtnBox!.y);
});

test("chakra colour ideas fold sits after the spirit section and outside the wardrobe card", async ({ page }) => {
  await page.goto("/?zw_entry=home", { waitUntil: "networkidle" });
  await page.locator('#wl-portals a[href="#today"]').click();

  const almanac = page.locator("#daily-almanac");
  await expect(almanac).toBeVisible();

  const chakra = almanac.locator("[data-chakra-colour-ideas]");
  await expect(chakra).toBeAttached();

  const placement = await almanac.evaluate((root) => {
    const wardrobe = root.querySelector(".zhaowu-today-section.is-wardrobe");
    const spirit = root.querySelector(".zhaowu-today-section.is-spirit");
    const chakraEl = root.querySelector("[data-chakra-colour-ideas]");
    if (!wardrobe || !spirit || !chakraEl) return { ok: false };
    const inWardrobe = wardrobe.contains(chakraEl);
    const afterSpirit = Boolean(spirit.compareDocumentPosition(chakraEl) & Node.DOCUMENT_POSITION_FOLLOWING);
    return { ok: true, inWardrobe, afterSpirit };
  });

  expect(placement.ok).toBe(true);
  expect(placement.inWardrobe).toBe(false);
  expect(placement.afterSpirit).toBe(true);

  await chakra.locator("summary").click();
  await expect(chakra).toContainText("不與五行或命盤喜忌直接對應");
});
