import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
});

async function useIllustrationManifest(page: Page, images: object) {
  await page.route(/\/src\/lib\/serial-images\.ts(?:\?|$)/, (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `export const SERIAL_IMAGES = ${JSON.stringify(images)}`,
    }),
  );
}

async function expectNoOverflow(page: Page) {
  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(375);
}

test("home and both serial readerships work with an empty illustration manifest", async ({ page }) => {
  await useIllustrationManifest(page, {});
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-home-serial-card]")).toBeVisible();
  await expectNoOverflow(page);

  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/serial/`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-series-world]")).toContainText(
      prefix ? "basic rules of the Three Realms and Nine Heavens" : "三界九天的基本規則",
    );
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);
    await expectNoOverflow(page);

    await page.goto(`${prefix}/serial/vol1/`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-serial-toc] [data-serial-toc-item]")).toHaveCount(6);
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);

    await page.goto(`${prefix}/serial/vol1/ch01`, { waitUntil: "domcontentloaded" });
    await expect(page.locator(`[data-serial-prose-lang="${prefix ? "en" : "zh"}"] p`).first()).toBeVisible();
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);
    await expectNoOverflow(page);
  }
});

test("configured images appear between paragraphs only when the chapter can be read", async ({ page }) => {
  const src = "/serial/img/test-illustration.webp";
  const fixture = { src, alt: { "zh-Hant": "測試插畫", en: "Test illustration" }, caption: { "zh-Hant": "圖說", en: "Caption" } };
  const chapterSlots = Object.fromEntries(
    ["ch01", "ch04", "ch05", "ch06"].flatMap((chapter) =>
      [1, 2, 3, 4, 5].map((index) => [`${chapter}-${index}`, fixture]),
    ),
  );
  await useIllustrationManifest(page, {
    intro: fixture,
    toc: fixture,
    "worldview-tian-tiao": fixture,
    "characters-shenzhao": fixture,
    ...chapterSlots,
  });
  await page.route(`**${src}`, async (route) => {
    const file = await page.request.get("/serial-gallery/shenzhao-portrait.webp");
    await route.fulfill({ response: file });
  });

  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/serial/`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-series-world-card='tian-tiao'] [data-serial-image]")).toHaveCount(1);
    await expect(page.locator("[data-series-character='shenzhao'] [data-serial-image]")).toHaveCount(1);
    const intro = page.locator("[data-serial-image='intro']");
    const image = intro.getByRole("img", { name: prefix ? "Test illustration" : "測試插畫" });
    await expect(image).toHaveAttribute("src", src);
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(intro.locator("figcaption")).toHaveText(prefix ? "Caption" : "圖說");
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    expect((await intro.boundingBox())!.width).toBeLessThanOrEqual(375);

    await page.goto(`${prefix}/serial/vol1/ch01`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-serial-prose-lang] > p + figure + p")).toHaveCount(5);
  }

  const paragraphs = Array.from({ length: 12 }, (_, i) => `Paragraph ${i + 1}`).join("\n");
  for (const chapter of ["ch04", "ch05", "ch06"]) {
    await page.goto(`/en/serial/vol1/${chapter}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-novel-vol1-chapter]")).toHaveAttribute("data-locked", "true");
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);
  }

  await page.route("**/functions/v1/novel-chapter", (route) =>
    route.fulfill({ json: { state: "ready", chapter: paragraphs, chapterEn: paragraphs } }),
  );
  for (const chapter of ["ch04", "ch05", "ch06"]) {
    await page.goto(`/en/serial/vol1/${chapter}?session_id=cs_live_testfixture1234`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-novel-vol1-paid-body][data-serial-prose-lang='en'] > p + figure + p")).toHaveCount(5);
    await expect(page.locator("[data-serial-image]")).toHaveCount(5);
  }
});
