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
  await expect(chakra).not.toHaveAttribute("open", "");
  await expect(chakra.locator("[data-chakra-colour-content]")).toBeHidden();
  await expect(chakra.locator("[data-chakra-colour-grid]")).toBeHidden();

  const collapsedBox = await chakra.boundingBox();
  expect(collapsedBox).not.toBeNull();
  expect(collapsedBox!.height).toBeLessThanOrEqual(56);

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
  await expect(chakra).toHaveAttribute("open", "");
  await expect(chakra.locator("[data-chakra-colour-grid]")).toBeVisible();
  await expect(chakra).toContainText("不與五行或命盤喜忌直接對應");
});

test("decorative wl-gallery is removed while seasonal quote remains", async ({ page }) => {
  await page.goto("/?zw_entry=home", { waitUntil: "networkidle" });
  await expect(page.locator(".zw-winter-quote")).toBeVisible();
  await expect(page.locator(".wl-gallery")).toHaveCount(0);
  await expect(page.locator('img:not(.wl-tile-art)[src*="-560.svg"]')).toHaveCount(0);
});

test("today-guide footer text never overlaps the fixed bottom-right dock at 390px", async ({ page }) => {
  await page.goto("/?zw_entry=home", { waitUntil: "networkidle" });
  await page.locator('#wl-portals a[href="#today"]').click();

  const shell = page.locator(".zhaowu-home-sheet-shell");
  const footerSpan = page.locator("#daily-almanac .zhaowu-today-guide__footer > span");
  await expect(footerSpan).toBeVisible();

  await footerSpan.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
  await expect(footerSpan).toBeVisible();

  const overlapCheck = await page.evaluate(() => {
    const span = document.querySelector("#daily-almanac .zhaowu-today-guide__footer > span");
    const btns = Array.from(document.querySelectorAll(".zhaowu-site-utility-dock .zhaowu-site-utility-buttons > button"));
    if (!span || btns.length === 0) return { ok: false, overlaps: [] as string[] };
    const sr = span.getBoundingClientRect();
    const overlaps: string[] = [];
    for (const [idx, btn] of btns.entries()) {
      const br = btn.getBoundingClientRect();
      const xOverlap = sr.left < br.right - 1 && sr.right > br.left + 1;
      const yOverlap = sr.top < br.bottom - 1 && sr.bottom > br.top + 1;
      if (xOverlap && yOverlap) {
        overlaps.push(`btn-${idx}`);
      }
    }
    return { ok: true, overlaps, spanRight: sr.right };
  });

  expect(overlapCheck.ok).toBe(true);
  expect(overlapCheck.overlaps).toEqual([]);

  // Also verify at exact scroll position where footer sits aligned with the bottom of the dock
  await shell.evaluate((el) => {
    const footer = document.querySelector("#daily-almanac .zhaowu-today-guide__footer");
    if (!footer) return;
    const rect = footer.getBoundingClientRect();
    el.scrollTop += rect.bottom - (window.innerHeight - 20);
  });

  const overlapAtBottom = await page.evaluate(() => {
    const span = document.querySelector("#daily-almanac .zhaowu-today-guide__footer > span");
    const btns = Array.from(document.querySelectorAll(".zhaowu-site-utility-dock .zhaowu-site-utility-buttons > button"));
    if (!span || btns.length === 0) return { ok: false, overlaps: [] as string[] };
    const sr = span.getBoundingClientRect();
    const overlaps: string[] = [];
    for (const [idx, btn] of btns.entries()) {
      const br = btn.getBoundingClientRect();
      const xOverlap = sr.left < br.right - 1 && sr.right > br.left + 1;
      const yOverlap = sr.top < br.bottom - 1 && sr.bottom > br.top + 1;
      if (xOverlap && yOverlap) {
        overlaps.push(`btn-${idx}`);
      }
    }
    return { ok: true, overlaps };
  });
  expect(overlapAtBottom.ok).toBe(true);
  expect(overlapAtBottom.overlaps).toEqual([]);
});
