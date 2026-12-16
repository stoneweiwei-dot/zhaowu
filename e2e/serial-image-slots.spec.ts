import { expect as baseExpect, test, type Page } from "@playwright/test";

// Serial chapter pages are heavy (full prose + illustrations) and this
// file walks ~100 of them; the 5s default expect timeout expired while
// pages were still rendering under load. Assertions are unchanged.
const expect = baseExpect.configure({ timeout: 15_000 });
import { SERIAL_IMAGES } from "../src/lib/serial-images";

test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: "block" });

test.beforeEach(async ({ context }) => {
  // Context-level so fresh pages (below) inherit it.
  await context.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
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
  test.setTimeout(90_000);
  await useIllustrationManifest(page, {});
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('#wl-portals a[href^="https://zhao-wu.com/novel-handoff/"]')).toBeVisible();
  await expectNoOverflow(page);

  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/serial/`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-series-world]")).toContainText(
      prefix ? "basic rules of the Three Realms and Nine Heavens" : "三界九天的基本規則",
    );
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);
    await expectNoOverflow(page);

    await page.goto(`${prefix}/serial/vol1/`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-serial-toc] [data-serial-toc-item]")).toHaveCount(21);
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);

    await page.goto(`${prefix}/serial/vol1/ch01`, { waitUntil: "domcontentloaded" });
    await expect(page.locator(`[data-serial-prose-lang="${prefix ? "en" : "zh"}"] p`).first()).toBeVisible();
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);
    await expectNoOverflow(page);
  }
});

test("configured images appear between paragraphs only when the chapter can be read", async ({ page: initialPage }) => {
  // Android local run took ~174s of the old 180s budget; CI runners are
  // slower. Budget only, assertions unchanged.
  test.setTimeout(300_000);
  // This walk loads ~100 heavy chapter pages in one renderer; under
  // memory pressure the renderer crashes mid-walk (seen locally and as
  // CI timeouts at the en pass). Rotate to a fresh page between segments
  // to release decoded images; every assertion stays the same.
  let page = initialPage;
  const freshPage = async () => {
    const next = await page.context().newPage();
    await page.close().catch(() => undefined);
    page = next;
  };
  for (const prefix of ["", "/en"]) {
    await page.goto(`${prefix}/serial/`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("a[href$='/serial/vol1/ch07']")).toContainText(prefix ? "Chapter 7: Lament of the Six Armors" : "第七章　六甲悲歌，血築幽關");
    await expect(page.locator("a[href$='/serial/vol1/ch08']")).toContainText(prefix ? "Chapter 8: Lanterns on the Yin River" : "第八章　陰河渡燈，東陵問卜");
    await expect(page.locator("a[href$='/serial/vol1/ch09']")).toContainText(prefix ? "Chapter 9: Burning the Blood Pool by Night" : "第九章　夜焚血池，東陵立契");
    await expect(page.locator("a[href$='/serial/vol1/ch10']")).toContainText(prefix ? "Chapter 10: The Unholy Altar of Bliss, a Dream Shattered by Tongue Blood" : "第十章　極樂妖壇，舌血破夢");
    await expect(page.locator("a[href$='/serial/vol1/ch11']")).toContainText(prefix ? "Chapter 11: Bright Feathers Swallow Calamity, and the Golden Cicada Slays the Impostor" : "第十一章　彩羽吞災，金蟬誅偽");
    await expect(page.locator("a[href$='/serial/vol1/ch12']")).toContainText(prefix ? "Chapter 12: Heaven Casts Its Killing Net, and Bronze Wades Through Blood" : "第十二章　天羅絕殺，青銅踏血");
    await expect(page.locator("a[href$='/serial/vol1/ch13']")).toContainText(prefix ? "Chapter 13: A Flood Dragon Churns the River, and the Water Palace Yields Its Jade" : "第十三章　怒蛟翻江，水府奪簡");
    await expect(page.locator("a[href$='/serial/vol1/ch13']")).toContainText(prefix ? "Chapter 13: A Flood Dragon Churns the River, and the Water Palace Yields Its Jade" : "第十三章　怒蛟翻江，水府奪簡");
    await expect(page.locator("a[href$='/serial/vol1/ch14']")).toContainText(prefix ? "Chapter 14: Black Wind Robs the Gold, and the Grand Duke Snatches Souls" : "第十四章　黑風劫金，太歲落魂");
    await expect(page.locator("a[href$='/serial/vol1/ch15']")).toContainText(prefix ? "Chapter 15: Bone-Fire Burns the Net, Baleful Flame Devours the Heart" : "第十五章　焚骨破網，戾火噬心");
    await expect(page.locator("a[href$='/serial/vol1/ch16']")).toContainText(prefix ? "Chapter 16: The False Dao of Xiqi, the Furnace Refining Lives" : "第十六章　西岐偽道，鼎爐煉生");
    await expect(page.locator("a[href$='/serial/vol1/ch17']")).toContainText(prefix ? "Chapter 17: The Sky Cracks Over the Western Wastes, and a Defiant Edge Seeks the Truth" : "第十七章　天裂西荒，逆鋒尋真");
    await expect(page.locator("a[href$='/serial/vol1/ch18']")).toContainText(prefix ? "Chapter 18: A Firestorm in the Rift, and Scorched Brilliance Recognizes Its Master" : "第十八章　裂隙火雛，焦明認主");
    await expect(page.locator("a[href$='/serial/vol1/ch19']")).toContainText(prefix ? "Chapter 19: The Demon Palace Reveals the Bones, and the Flow of the Yellow Springs Is Severed" : "第十九章　魔宮照骨，黃泉斷流");
    await expect(page.locator("a[href$='/serial/vol1/ch20']")).toContainText(prefix ? "Chapter 20: The Ancient Ferry Has No Boat, and the Yin Registry Binds the Souls" : "第二十章　古渡無舟，陰籍鎖魂");
    await expect(page.locator("a[href$='/serial/vol1/ch21']")).toContainText(prefix ? "Chapter 21: The Yin City Extracts Souls, and the Nether Pools Wash Away Memories" : "第二十一章　陰城抽魂，冥池洗憶");
    await expect(page.locator("[data-series-world-card='tian-tiao'] [data-serial-image]")).toHaveCount(1);
    await expect(page.locator("[data-series-character='shenzhao'] [data-serial-image]")).toHaveCount(1);
    const intro = page.locator("[data-serial-image='intro']");
    const image = intro.getByRole("img", { name: "九重天雲海層疊，少年獨立崖邊仰望星辰" });
    await expect(image).toHaveAttribute("src", "/serial/img/intro.webp");
    await expect(image).toHaveAttribute("loading", "lazy");
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    expect((await intro.boundingBox())!.width).toBeLessThanOrEqual(375);

    await page.goto(`${prefix}/serial/vol1/ch01`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-serial-prose-lang] > p + figure")).toHaveCount(5);
    await freshPage();
  }

  // Locked/preview segments assert illustrations are absent from the DOM;
  // aborting the image bytes there keeps ~50 page loads from decoding
  // artwork nobody checks, which was crashing the renderer.
  const abortSerialImages = (route: import("@playwright/test").Route) => route.abort();
  await page.context().route("**/serial/img/**", abortSerialImages);
  for (const chapter of ["ch04", "ch05", "ch06", "ch07", "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "ch14", "ch15", "ch16", "ch17", "ch18", "ch19", "ch20", "ch21"]) {
    await page.goto(`/en/serial/vol1/${chapter}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-novel-vol1-chapter]")).toHaveAttribute("data-locked", "true");
    await expect(page.locator("[data-serial-image]")).toHaveCount(0);
  }

  await freshPage();
  for (const chapter of ["ch07", "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "ch14", "ch15", "ch16", "ch17", "ch18", "ch19", "ch20", "ch21"] as const) {
    for (const prefix of ["", "/en"]) {
      await page.goto(`${prefix}/serial/vol1/${chapter}`, { waitUntil: "domcontentloaded" });
      const preview = page.locator("[data-serial-preview]");
      await expect(preview).toHaveAttribute("lang", prefix ? "en" : "zh-Hant");
      await expect(preview.locator("p")).toHaveCount(3);
      await expect(page.locator("header a, header button").filter({ hasText: /A\$|unlock|開通/i })).toHaveCount(0);
      await expect(page.locator("#buy")).toBeVisible();
      expect(await preview.evaluate((element) =>
        Boolean(element.compareDocumentPosition(document.getElementById("buy")!) & Node.DOCUMENT_POSITION_FOLLOWING),
      )).toBe(true);
      await expectNoOverflow(page);
    }
  }

  await page.context().unroute("**/serial/img/**", abortSerialImages);
});

// Split from the test above: together they walk ~100 heavy pages and
// exceeded any single-test budget under load, masking real failures.
test("paid chapters place configured images after their paragraphs (count and zh placement)", async ({ page: initialPage }) => {
  test.setTimeout(180_000);
  let page = initialPage;
  const freshPage = async () => {
    const next = await page.context().newPage();
    await page.close().catch(() => undefined);
    page = next;
  };
  await page.context().route("**/functions/v1/novel-chapter", (route) => {
    const { chapterId } = route.request().postDataJSON() as { chapterId: string };
    const chapter = chapterId.split("/").at(-1);
    const placements = Object.entries(SERIAL_IMAGES).flatMap(([key, image]) =>
      key.startsWith(`${chapter}-`) && "placement" in image ? [image.placement] : [],
    );
    return route.fulfill({
      json: {
        state: "ready",
        chapter: placements.map(({ zh }) => zh).join("\n"),
        chapterEn: placements.map(({ en }) => en).join("\n"),
      },
    });
  });
  // Count-only segment: abort image bytes so 18 heavy pages do not
  // decode artwork nobody checks here (placement/naturalWidth below).
  const abortSerialImages = (route: import("@playwright/test").Route) => route.abort();
  await page.context().route("**/serial/img/**", abortSerialImages);
  for (const chapter of ["ch04", "ch05", "ch06", "ch07", "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "ch14", "ch15", "ch16", "ch17", "ch18", "ch19", "ch20", "ch21"]) {
    await page.goto(`/en/serial/vol1/${chapter}?session_id=cs_live_testfixture1234`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-novel-vol1-paid-body][data-serial-prose-lang='en'] > p + figure")).toHaveCount(5);
    await expect(page.locator("[data-serial-image]")).toHaveCount(5);
  }
  await page.context().unroute("**/serial/img/**", abortSerialImages);

  await freshPage();
  for (const chapter of ["ch07", "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "ch14", "ch15", "ch16", "ch17", "ch18", "ch19", "ch20", "ch21"] as const) {
    for (const language of ["zh"] as const) {
      const prefix = "";
      await page.goto(`${prefix}/serial/vol1/${chapter}?session_id=cs_live_testfixture1234`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("[data-serial-preview]")).toHaveCount(0);
      const prose = page.locator(`[data-novel-vol1-paid-body][data-serial-prose-lang="${language}"]`);
      for (const place of [1, 2, 3, 4, 5] as const) {
        const slot = `${chapter}-${place}` as const;
        const figure = prose.locator(`[data-serial-image="${slot}"]`);
        const image = figure.locator("img");
        await expect(figure.locator("xpath=preceding-sibling::*[1]")).toContainText(SERIAL_IMAGES[slot].placement[language]);
        await expect(image).toHaveAttribute("src", SERIAL_IMAGES[slot].src);
        await image.scrollIntoViewIfNeeded();
        await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(SERIAL_IMAGES[slot].width);
      }
      await expectNoOverflow(page);
    }
  }
});

// Split from the zh placement test above: together the paid walk
// exceeded the 180s budget under load (timed out at ch20 zh locally),
// masking real failures. Every assertion is unchanged.
test("paid chapters place configured images after their paragraphs (en placement and bilingual)", async ({ page }) => {
  test.setTimeout(180_000);
  await page.context().route("**/functions/v1/novel-chapter", (route) => {
    const { chapterId } = route.request().postDataJSON() as { chapterId: string };
    const chapter = chapterId.split("/").at(-1);
    const placements = Object.entries(SERIAL_IMAGES).flatMap(([key, image]) =>
      key.startsWith(`${chapter}-`) && "placement" in image ? [image.placement] : [],
    );
    return route.fulfill({
      json: {
        state: "ready",
        chapter: placements.map(({ zh }) => zh).join("\n"),
        chapterEn: placements.map(({ en }) => en).join("\n"),
      },
    });
  });
  for (const chapter of ["ch07", "ch08", "ch09", "ch10", "ch11", "ch12", "ch13", "ch14", "ch15", "ch16", "ch17", "ch18", "ch19", "ch20", "ch21"] as const) {
    for (const language of ["en"] as const) {
      const prefix = language === "en" ? "/en" : "";
      await page.goto(`${prefix}/serial/vol1/${chapter}?session_id=cs_live_testfixture1234`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("[data-serial-preview]")).toHaveCount(0);
      const prose = page.locator(`[data-novel-vol1-paid-body][data-serial-prose-lang="${language}"]`);
      for (const place of [1, 2, 3, 4, 5] as const) {
        const slot = `${chapter}-${place}` as const;
        const figure = prose.locator(`[data-serial-image="${slot}"]`);
        const image = figure.locator("img");
        await expect(figure.locator("xpath=preceding-sibling::*[1]")).toContainText(SERIAL_IMAGES[slot].placement[language]);
        await expect(image).toHaveAttribute("src", SERIAL_IMAGES[slot].src);
        await image.scrollIntoViewIfNeeded();
        await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(SERIAL_IMAGES[slot].width);
      }
      await expectNoOverflow(page);
    }
  }
  await page.locator("[data-serial-lang-mode='bilingual']").click();
  const firstPair = page.locator("[data-novel-vol1-paid-body] [data-paragraph-index='0'] > p");
  await expect(firstPair.nth(0)).toHaveAttribute("lang", "en");
  await expect(firstPair.nth(1)).toHaveAttribute("lang", "zh-Hant");
});

test("published chapter images follow the scene in each language", async ({ page }) => {
  // Six chapter loads with five illustrations each; the 30s default cut
  // this off under load (page crash / timeout in the en pass).
  test.setTimeout(90_000);
  for (const chapter of ["ch01", "ch02", "ch03"] as const) {
    for (const language of ["zh", "en"] as const) {
      const prefix = language === "en" ? "/en" : "";
      await page.goto(`${prefix}/serial/vol1/${chapter}`, { waitUntil: "domcontentloaded" });
      const prose = page.locator(`[data-serial-prose-lang="${language}"]`);
      await expect(prose.locator("[data-serial-image]")).toHaveCount(5);
      for (const place of [1, 2, 3, 4, 5] as const) {
        const slot = `${chapter}-${place}` as const;
        const figure = prose.locator(`[data-serial-image="${slot}"]`);
        const image = SERIAL_IMAGES[slot];
        await expect(figure.locator("xpath=preceding-sibling::*[1]")).toContainText(image.placement[language]);
        await expect(figure.locator("img")).toHaveAttribute("width", String(image.width));
        await expect(figure.locator("img")).toHaveAttribute("height", String(image.height));
      }
      await expectNoOverflow(page);
    }
  }
});
