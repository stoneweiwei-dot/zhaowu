import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, locale: "zh-TW", reducedMotion: "reduce", serviceWorkers: "block" });

for (const width of [390, 320]) {
  test(`homepage paintings and controls scroll with the paper at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("**/api/owner-data?view=site-skin", route =>
      route.fulfill({ json: { configured: true, skin: "solar-minor-snow" } }));
    await page.goto("/?zw_entry=home", { waitUntil: "networkidle" });
    const home = page.locator(".zw-painted-home");
    const shell = page.locator(".zhaowu-route-home");
    await expect(home.locator(".zw-v2-season")).toBeVisible();
    await expect(home.locator(".zw-v2-season")).toHaveCSS("position", "static");
    await expect(shell.locator(".zhaowu-site-utility-dock")).toHaveCSS("position", "fixed");
    await expect(home.locator(".zw-stage")).toHaveCSS("position", "absolute");
    await expect(home.locator(".zw-stage")).toHaveCSS("mask-image", /gradient/);
    const cards = home.locator('#wl-portals > .wl-tile');
    await expect(cards).toHaveCount(5);
    const paintings = cards.locator('img.wl-tile-art');
    await expect(paintings).toHaveCount(6);
    for (const painting of await paintings.all()) {
      await painting.scrollIntoViewIfNeeded();
      await expect.poll(() => painting.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await expect(painting).toHaveCSS("object-fit", "cover");
      await expect(painting).toHaveCSS("mask-image", /gradient/);
    }

    let previousTop = 0;
    for (const fraction of [0.1, 0.5, 0.9]) {
      const result = await shell.evaluate(async (el, fraction) => {
        el.scrollTo({ top: (el.scrollHeight - el.clientHeight) * fraction, behavior: "instant" });
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        const visible = (rect: DOMRect) => rect.width > 0 && rect.height > 0
          && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
        const blocks = Array.from(el.querySelectorAll("main :is(h1,h2,h3,p,label,legend,strong,small)"))
          .filter(block => visible(block.getBoundingClientRect()));
        const collisions: string[] = [];
        for (const layer of document.body.querySelectorAll("*")) {
          // The utility dock is deliberately fixed bottom-right (asserted
          // above and in home-utility-dock-fixed.spec.ts); transiently
          // passing over scrolling text at 320px is its design, not a
          // sticky layer trapping content. Every other fixed/sticky
          // layer still counts as a collision.
          if (layer.closest(".zhaowu-site-utility-dock")) continue;
          const style = getComputedStyle(layer);
          if (!["sticky", "fixed"].includes(style.position) || style.visibility === "hidden" || style.opacity === "0") continue;
          const area = layer.getBoundingClientRect();
          if (!visible(area)) continue;
          for (const block of blocks) {
            if (layer.contains(block) || block.contains(layer)) continue;
            const range = document.createRange();
            range.selectNodeContents(block);
            if (Array.from(range.getClientRects()).some(r => visible(r)
              && r.left < area.right && r.right > area.left && r.top < area.bottom && r.bottom > area.top)) {
              collisions.push(`${layer.tagName}.${layer.className} over ${block.textContent?.slice(0, 24)}`);
            }
          }
        }
        return {
          top: el.scrollTop, textBlocks: blocks.length, collisions,
          overflow: Math.max(el.scrollWidth - el.clientWidth, document.documentElement.scrollWidth - innerWidth),
        };
      }, fraction);
      expect(result.top).toBeGreaterThan(previousTop);
      expect(result.textBlocks).toBeGreaterThan(0);
      expect(result.overflow).toBeLessThanOrEqual(0);
      expect(result.collisions).toEqual([]);
      previousTop = result.top;
    }
  });
}
