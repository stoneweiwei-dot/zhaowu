import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

const MOCK = `
  window.__spoken = [];
  window.__cancels = 0;
  class U { constructor(text) { this.text = text; this.lang = ""; this.rate = 1; this.voice = null; } }
  Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: U });
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    speak(u) { window.__spoken.push({ text: u.text, lang: u.lang, rate: u.rate }); setTimeout(() => u.onend && u.onend({}), 40); },
    cancel() { window.__cancels += 1; },
    getVoices() { return [{ lang: "zh-CN", name: "cn" }, { lang: "zh-TW", name: "tw" }, { lang: "en-US", name: "us" }]; },
    pause() {}, resume() {},
  } });
`;

for (const [label, path, zh] of [
  ["zh", "/serial/vol1/ch01", true],
  ["en", "/en/serial/vol1/ch01", false],
] as const) {
  test(`listen button sits under the ${label} chapter title and plays paragraph by paragraph`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
    await page.addInitScript(MOCK);
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const play = page.locator("[data-serial-listen-play]");
    await expect(play).toBeVisible();
    await expect(play).toContainText(zh ? "聽書" : "Listen");
    // Button is below the h1 and inside the header, not inside the article.
    const [h1, btn] = await Promise.all([page.locator("h1").first().boundingBox(), play.boundingBox()]);
    expect(btn!.y).toBeGreaterThan(h1!.y + h1!.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await expect(page.locator("article[data-novel-vol1-chapter]")).toHaveAttribute("lang", zh ? "zh-Hant" : "en");

    await play.click();
    await expect(page.locator("[data-listening='true']")).toHaveCount(1);
    await expect(page.locator("[data-serial-listen-toggle]")).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as any).__spoken.length)).toBeGreaterThan(2);
    const spoken = await page.evaluate(() => (window as any).__spoken as { text: string; lang: string }[]);
    expect(spoken.every((s) => s.text.length < 200)).toBe(true);
    expect(spoken[0].lang).toBe(zh ? "zh-TW" : "en-US");
    // image alt/caption and paywall text are never spoken
    const alts = await page.locator("article img").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).alt).filter(Boolean));
    for (const alt of alts) expect(spoken.some((s) => s.text.includes(alt))).toBe(false);

    await page.locator("[data-serial-listen-toggle]").click(); // pause
    await expect(page.locator("[data-serial-listen]")).toHaveAttribute("data-listen-status", "paused");
    await page.locator("[data-serial-listen-toggle]").click(); // resume
    await expect(page.locator("[data-serial-listen]")).toHaveAttribute("data-listen-status", "playing");
    await page.locator("[data-serial-listen-rate]").selectOption("1.5");
    await expect.poll(() => page.evaluate(() => (window as any).__spoken.at(-1).rate)).toBe(1.5);
    await page.locator("[data-serial-listen-stop]").click();
    await expect(page.locator("[data-serial-listen-play]")).toBeVisible();
    await expect(page.locator("[data-listening]")).toHaveCount(0);
  });

  test(`listen button is hidden when speechSynthesis is unsupported (${label})`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
    await page.addInitScript("Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });");
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page.locator("article[data-novel-vol1-chapter] p").first()).toBeVisible();
    await expect(page.locator("[data-serial-listen]")).toHaveCount(0);
  });
}

test("locked chapter: ch07 reads only the free preview paragraphs, ch04 (paywall only) has no button", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
  await page.addInitScript(MOCK);
  await page.goto("/serial/vol1/ch07", { waitUntil: "domcontentloaded" });
  const preview = page.locator("[data-serial-preview] p");
  await expect(preview.first()).toBeVisible();
  const expected = await preview.allTextContents();
  await page.locator("[data-serial-listen-play]").click();
  await expect.poll(() => page.evaluate(() => (window as any).__spoken.length)).toBeGreaterThanOrEqual(expected.length);
  await page.waitForTimeout(600);
  const spoken = (await page.evaluate(() => (window as any).__spoken as { text: string }[])).map((s) => s.text).join("");
  expect(spoken.replace(/\s/g, "")).toBe(expected.join("").replace(/\s/g, ""));
  await page.goto("/serial/vol1/ch04", { waitUntil: "domcontentloaded" });
  await expect(page.locator("article[data-novel-vol1-chapter]")).toBeVisible();
  await expect(page.locator("[data-serial-listen]")).toHaveCount(0);
});
