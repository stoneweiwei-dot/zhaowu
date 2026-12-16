import { expect, type Page } from "@playwright/test";

// WebKit defers the first animation frame until it receives the module
// response. Request the real entry after measuring
// that frame. This leaves the page's eight-second fallback timer running.
export async function checkFirstPaint(page: Page, failBeacon = false) {
  const beacon = "https://static.cloudflareinsights.com/beacon.min.js";
  if (failBeacon) await page.route(beacon, route => route.abort());
  // Keep the entry's URL intact. Split chunks import bindings from it.
  await page.route("**/", async route => {
    const response = await route.fetch();
    const html = await response.text();
    const entry = /<script\b[^>]*\bsrc="\/(?:src\/main\.tsx|assets\/index-[^/]+\.js)(?:\?[^"]*)?"[^>]*>/;
    const body = html.replace(entry, tag => tag.replace('type="module"', 'type="application/x-held-module"'));
    await route.fulfill({ response, body });
  }, { times: 1 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  if (failBeacon) {
    const failed = page.waitForEvent("requestfailed", req => req.url() === beacon);
    await page.addScriptTag({ url: beacon }).catch(() => undefined);
    await failed;
  }
  const shell = page.locator("#root > main.zw-static-shell");
  await expect(shell).toHaveCount(1);
  await expect(shell).toBeHidden();
  await expect(shell.locator("h1")).toBeHidden();
  const paint = await shell.evaluate(el => new Promise(resolve => {
    requestAnimationFrame(() => resolve({
      js: document.documentElement.classList.contains("js"),
      display: getComputedStyle(el).display,
      rects: el.getClientRects().length,
    }));
  }));
  expect(paint).toEqual({ js: true, display: "none", rects: 0 });
  await page.locator('script[type="application/x-held-module"]').evaluate(held => {
    const script = document.createElement("script");
    script.type = "module";
    script.src = (held as HTMLScriptElement).src;
    held.replaceWith(script);
  });
}
