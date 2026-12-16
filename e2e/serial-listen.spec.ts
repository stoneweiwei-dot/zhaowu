import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

const MOCK = `
  window.__spoken = [];
  window.__cancels = 0;
  let active;
  window.__finishSpeech = () => {
    const finished = active;
    active = undefined;
    finished?.onend?.({});
  };
  class U { constructor(text) { this.text = text; this.lang = ""; this.rate = 1; this.voice = null; } }
  Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: U });
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    speak(u) {
      active = u;
      window.__spoken.push({ text: u.text, lang: u.lang, rate: u.rate, voice: u.voice?.name });
      if (!window.__manualSpeech) setTimeout(() => { if (active === u) window.__finishSpeech(); }, 40);
    },
    cancel() { active = undefined; window.__cancels += 1; },
    getVoices() { return [{ lang: "zh-CN", name: "cn" }, { lang: "zh-TW", name: "tw" }, { lang: "zh-TW", name: "Microsoft YunJhe Online (Natural)" }, { lang: "en-US", name: "us" }, { lang: "en-US", name: "Alex" }]; },
    pause() {}, resume() {},
  } });
`;

for (const [label, path, zh] of [
  ["zh", "/serial/vol1/ch01", true],
  ["en", "/en/serial/vol1/ch01", false],
] as const) {
  test(`listen button sits under the ${label} chapter title and plays paragraph by paragraph`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
    // Advance playback explicitly so it cannot finish while WebKit waits to click Pause.
    await page.addInitScript("window.__manualSpeech = true;\n" + MOCK);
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
    for (let count = 2; count <= 3; count += 1) {
      await page.evaluate(() => (window as any).__finishSpeech());
      await expect.poll(() => page.evaluate(() => (window as any).__spoken.length)).toBe(count);
    }
    const spoken = await page.evaluate(() => (window as any).__spoken as { text: string; lang: string; voice: string }[]);
    expect(spoken.every((s) => s.text.length < 200)).toBe(true);
    expect(spoken[0].lang).toBe(zh ? "zh-TW" : "en-US");
    expect(spoken[0].voice).toBe(zh ? "Microsoft YunJhe Online (Natural)" : "Alex");
    // image alt/caption and paywall text are never spoken
    const alts = await page.locator("article img").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).alt).filter(Boolean));
    for (const alt of alts) expect(spoken.some((s) => s.text.includes(alt))).toBe(false);

    const lastChunk = spoken.at(-1)!.text;
    const cancelsBeforePause = await page.evaluate(() => (window as any).__cancels);
    await page.locator("[data-serial-listen-toggle]").click(); // pause
    await expect(page.locator("[data-serial-listen]")).toHaveAttribute("data-listen-status", "paused");
    expect(await page.evaluate(() => (window as any).__cancels)).toBeGreaterThan(cancelsBeforePause);
    await page.evaluate(() => (window as any).__finishSpeech());
    expect(await page.evaluate(() => (window as any).__spoken.length)).toBe(3);
    await page.locator("[data-serial-listen-toggle]").click(); // resume
    await expect(page.locator("[data-serial-listen]")).toHaveAttribute("data-listen-status", "playing");
    await expect.poll(() => page.evaluate(() => (window as any).__spoken.length)).toBe(4);
    expect(await page.evaluate(() => (window as any).__spoken.at(-1).text)).toBe(lastChunk);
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
    await expect(page.locator("[data-serial-listen-play]")).toHaveCount(0);
    await expect(page.locator("audio[data-serial-listen-audio][controls]")).toBeVisible();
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

test("MP3 fallback: shown on free chapters only when the file exists; never requested for paid chapters", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
  await page.addInitScript("Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true });");
  const requested: string[] = [];
  await page.route(/\/audio\/ch\d+-(zh|en)\.mp3$/, (route) => {
    requested.push(new URL(route.request().url()).pathname);
    return route.fulfill({ status: 200, contentType: "audio/mpeg", body: "" });
  });
  await page.goto("/serial/vol1/ch01", { waitUntil: "domcontentloaded" });
  await expect(page.locator("audio[data-serial-listen-audio][controls]")).toHaveAttribute("src", "/audio/ch01-zh.mp3");
  await expect(page.locator("audio[data-serial-listen-audio]")).toHaveAttribute("preload", "none");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto("/en/serial/vol1/ch02", { waitUntil: "domcontentloaded" });
  await expect(page.locator("audio[data-serial-listen-audio]")).toHaveAttribute("src", "/audio/ch02-en.mp3");
  await page.goto("/serial/vol1/ch07", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-serial-preview] p").first()).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator("audio[data-serial-listen-audio]")).toHaveCount(0);
  expect(requested.some((p) => /ch(0[4-9]|[12]\d)-/.test(p))).toBe(false);
});
