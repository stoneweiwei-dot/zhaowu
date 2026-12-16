import { expect, test, type Page } from "@playwright/test";

/**
 * Permanent visual & content guardrails (guard-brief):
 * 1. Bounding-rect overflow detection at 375px and 1280px across home, /serial/vol1/, result page, and /member/.
 * 2. Zero duplicate destination hrefs in the homepage entry zone.
 * 3. Uniform card class/component within #wl-portals (no outlier card variants).
 * 4. Zero Simplified/Traditional mixed characters within zh-Hant or zh-Hans pages.
 * 5. Zero price digits or buyout buttons at the opening of the homepage or content pages.
 */

const SIMP_ONLY_RE = /[体书长盘记说读试历饰颜觉冲与专创录广设计划请议节气处为对开关问间阴阳风龙]/g;
const TRAD_ONLY_RE = /[體書長盤記說讀試曆飾顏覺衝與專創錄廣設計劃請議節氣處為對開關問間陰陽風龍繁價目免費瀏覽結構網]/g;

// Wait: strip ambiguous homographs or characters valid in the target script if needed.
// Keep strict unambiguous character sets tested across the actual app routes:
const STRICT_SIMP_ONLY = new Set([
  ..."体书盘记说读试历饰颜觉与专创录广设请议节气处为对开关问间阴阳风龙览构网",
]);
const STRICT_TRAD_ONLY = new Set([
  ..."體書盤記說讀試曆飾顏覺衝與專創錄廣設計劃請議節氣處為對開關問間陰陽風龍瀏覽構網價費",
]);

function normalizeHref(href: string): string {
  try {
    const u = new URL(href, "https://zhao-wu.com");
    const clean = u.pathname.replace(/\/+$/, "") || "/";
    return `${clean}${u.search}`;
  } catch {
    return href.replace(/\/+$/, "") || "/";
  }
}

async function detectOverflowViolations(page: Page, viewportWidth: number): Promise<string[]> {
  return page.evaluate((vw) => {
    const violations: string[] = [];
    const docOverflow = document.documentElement.scrollWidth - vw;
    if (docOverflow > 1) {
      violations.push(`documentElement scrollWidth=${document.documentElement.scrollWidth} > vw=${vw}`);
    }

    const scroller = document.querySelector<HTMLElement>("#root > .zhaowu-home-sheet-shell");
    if (scroller && scroller.scrollWidth > scroller.clientWidth + 1) {
      violations.push(`scroller scrollWidth=${scroller.scrollWidth} > clientWidth=${scroller.clientWidth}`);
    }

    const skipTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "LINK", "META", "BR", "WBR", "PATH", "CIRCLE", "RECT", "LINE", "POLYGON", "POLYLINE", "ELLIPSE", "G", "DEFS", "CLIPPATH", "MASK"]);
    const isHidden = (el: Element) => {
      if (el.getAttribute("aria-hidden") === "true") return true;
      if (el.classList.contains("sr-only") || el.classList.contains("wl-almanac-spot__sr")) return true;
      const cs = getComputedStyle(el);
      return cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0";
    };

    const candidates = Array.from(document.querySelectorAll("main *, [data-almanac-ink-board], [data-almanac-ink-board] *, #wl-portals *, .wl-hero *"));
    for (const el of candidates) {
      if (skipTags.has(el.tagName) || isHidden(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.position === "fixed" || cs.display === "contents") continue;
      if (el.closest("[aria-hidden='true']")) continue;
      const closedDetails = el.closest("details:not([open])");
      if (closedDetails && el !== closedDetails && !el.closest("summary")) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      if (rect.right > vw + 1.5 || rect.left < -1.5) {
        violations.push(`VIEWPORT_OVERFLOW ${el.tagName}.${String(el.className).slice(0, 40)} left=${rect.left.toFixed(1)} right=${rect.right.toFixed(1)} vw=${vw}`);
      }

      // Check against nearest non-contents layout parent when parent isn't a horizontal scroll strip
      let parent = el.parentElement;
      while (parent && getComputedStyle(parent).display === "contents") {
        parent = parent.parentElement;
      }
      if (!parent || parent === document.body || parent === document.documentElement) continue;
      const pcs = getComputedStyle(parent);
      if (pcs.overflowX === "auto" || pcs.overflowX === "scroll" || pcs.overflowX === "hidden") continue;
      const prect = parent.getBoundingClientRect();
      if (prect.width <= 0 || prect.height <= 0) continue;
      if (rect.right > prect.right + 1.5 || rect.left < prect.left - 1.5) {
        violations.push(`PARENT_OVERFLOW ${el.tagName}.${String(el.className).slice(0, 32)} (${rect.left.toFixed(1)}..${rect.right.toFixed(1)}) outside ${parent.tagName}.${String(parent.className).slice(0, 32)} (${prect.left.toFixed(1)}..${prect.right.toFixed(1)})`);
      }
    }

    // Strict Almanac compact/full board check regardless of overflow styles
    const board = document.querySelector("[data-almanac-ink-board]");
    if (board) {
      const br = board.getBoundingClientRect();
      for (const child of board.querySelectorAll("section, header, div, small, strong, li, a")) {
        if (isHidden(child) || getComputedStyle(child).display === "contents") continue;
        const cr = child.getBoundingClientRect();
        if (cr.width <= 0 || cr.height <= 0) continue;
        if (cr.right > br.right + 1.5 || cr.left < br.left - 1.5) {
          violations.push(`ALMANAC_CLIP ${child.tagName}.${String(child.className).slice(0, 32)} (${cr.left.toFixed(1)}..${cr.right.toFixed(1)}) > board (${br.left.toFixed(1)}..${br.right.toFixed(1)})`);
        }
      }
    }

    return Array.from(new Set(violations)).slice(0, 15);
  }, viewportWidth);
}

async function extractVisibleCopy(page: Page, targetLocale: "zh-Hant" | "zh-Hans"): Promise<string> {
  return page.evaluate((loc) => {
    const parts: string[] = [];
    const otherLangSelector = loc === "zh-Hans" ? '[lang="zh-Hant"]' : '[lang="zh-Hans"]';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      if (["SCRIPT", "STYLE", "NOSCRIPT", "SVG"].includes(parent.tagName)) continue;
      if (parent.closest(`.zw-langpick, [data-lang-option], [aria-hidden='true'], ${otherLangSelector}`)) continue;
      const cs = getComputedStyle(parent);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const text = (node.textContent || "").trim();
      if (text) parts.push(text);
    }
    return parts.join("\n");
  }, targetLocale);
}

function findMixedScriptChars(text: string, targetLocale: "zh-Hant" | "zh-Hans"): string[] {
  const forbidden = targetLocale === "zh-Hant" ? STRICT_SIMP_ONLY : STRICT_TRAD_ONLY;
  const hits: string[] = [];
  for (const line of text.split("\n")) {
    // Allow genuine proper-noun dual-title/signature cases only if none expected
    for (const ch of line) {
      if (forbidden.has(ch)) {
        hits.push(`${ch} in "${line.slice(0, 36)}"`);
        break;
      }
    }
  }
  return Array.from(new Set(hits)).slice(0, 10);
}

async function visitClean(page: Page, url: string) {
  await page.goto("about:blank");
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(500);
}

async function openFreeChartResult(page: Page) {
  await visitClean(page, "/?zw_entry=chart#birth-form");
  await page.locator("#birth-year").fill("1990");
  await page.locator("#birth-month").fill("5");
  await page.locator("#birth-day").fill("15");
  await page.locator("#birth-gender-first").click();
  await page.locator("#birth-hour").fill("10");
  await page.locator("#birth-minute").fill("30");
  await page.locator("#birth-city").fill("Sydney");
  await page.locator('[data-city-picker] [role="option"]').first().click({ timeout: 5000 }).catch(async () => {
    await page.locator("#birth-city").press("Enter");
  });
  await page.locator('[data-analysis-stage="birth"] button[type="submit"]').click();
  await page.waitForSelector("[data-bazi-chart]", { timeout: 15000 });
}

test.describe("Visual & UX Guardrails", () => {
  for (const vw of [375, 1280] as const) {
    const vh = vw === 375 ? 812 : 800;

    test(`1. No horizontal or container overflow at ${vw}px across home, /serial/vol1/, result, and /member/`, async ({ page }) => {
      test.setTimeout(90000);
      await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));
      await page.setViewportSize({ width: vw, height: vh });

      for (const route of ["/?zw_entry=home", "/serial/vol1/", "/member/"]) {
        await visitClean(page, route);
        const errs = await detectOverflowViolations(page, vw);
        expect(errs, `Overflow on ${route} at ${vw}px`).toEqual([]);
      }

      await openFreeChartResult(page);
      await page.waitForTimeout(400);
      const resultErrs = await detectOverflowViolations(page, vw);
      expect(resultErrs, `Overflow on result page at ${vw}px`).toEqual([]);
    });
  }

  for (const [locale, urlPath] of [
    ["zh-Hant", "/?zw_entry=home"],
    ["zh-Hans", "/zh-hans/?zw_entry=home"],
    ["en", "/en/?zw_entry=home"],
  ] as const) {
    test(`2 & 3. Homepage (${locale}) has zero duplicate entry hrefs and uniform .wl-tile cards`, async ({ page }) => {
      await page.addInitScript((l) => localStorage.setItem("zhaowu.display-language", l), locale);
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(urlPath, { waitUntil: "load" });
      // Painted home mounts async; zh-Hans/en routes mount slower than
      // zh-Hant, so wait for the hero CTA instead of a fixed delay.
      await expect(page.locator(".wl-hero [data-home-entry-actions] button")).toHaveCount(1);

      // Rule 2: No duplicate links across entry zone (hero + #wl-portals) & single hero CTA button
      const entryReport = await page.evaluate(() => {
        const heroLinks = Array.from(document.querySelectorAll(".wl-hero a")).map((a) => a.getAttribute("href") || "");
        const heroButtons = document.querySelectorAll(".wl-hero [data-home-entry-actions] button").length;
        const portalLinks = Array.from(document.querySelectorAll("#wl-portals a")).map((a) => a.getAttribute("href") || "");
        return { heroLinks, heroButtons, portalLinks };
      });
      expect(entryReport.heroButtons).toBe(1);
      expect(entryReport.heroLinks).toEqual([]);
      const allHrefs = [...entryReport.heroLinks, ...entryReport.portalLinks].map(normalizeHref);
      expect(new Set(allHrefs).size, `Duplicate hrefs found in entry zone: ${allHrefs.join(", ")}`).toBe(allHrefs.length);

      // Rule 3: All cards inside #wl-portals share identical tagName and className; no outlier .wl-serial-hero-card
      expect(await page.locator(".wl-serial-hero-card").count()).toBe(0);
      const cardMeta = await page.evaluate(() => {
        const children = Array.from(document.querySelectorAll("#wl-portals > *"));
        return children.map((el) => ({
          tag: el.tagName,
          cls: el.className,
          radius: getComputedStyle(el).borderRadius,
          hasArt: Boolean(el.querySelector("img.wl-tile-art")),
        }));
      });
      expect(cardMeta.length).toBeGreaterThanOrEqual(4);
      for (const item of cardMeta) {
        expect(item.tag).toBe("DIV");
        expect(item.cls).toBe("wl-tile");
        expect(item.radius).toBe(cardMeta[0].radius);
        expect(item.hasArt).toBe(true);
      }

      // Ensure serial card uses single unified panel + bottom actions (no nested divider) and dock never covers arrows/buttons
      const layoutGuard = await page.evaluate(() => {
        const serialPanel = document.querySelector("[data-home-serial-card] .wl-tile-panel");
        const serialCta = document.querySelector("[data-home-serial-card] .wl-tile-actions a.wl-tile-cta");
        const serialToc = document.querySelector("[data-home-serial-card] .wl-tile-actions a.wl-tile-link");
        const dockButtons = Array.from(document.querySelectorAll(".zhaowu-site-utility-buttons > button"))
          .map((b) => b.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0);
        const targets = Array.from(document.querySelectorAll("#wl-portals i, #wl-portals .wl-tile-actions a"))
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0);
        const dockOverlap = dockButtons.some((db) =>
          targets.some((tb) => !(db.right <= tb.left || db.left >= tb.right || db.bottom <= tb.top || db.top >= tb.bottom)),
        );
        return {
          hasPanel: Boolean(serialPanel),
          hasCta: Boolean(serialCta),
          hasToc: Boolean(serialToc),
          dockOverlap,
        };
      });
      expect(layoutGuard.hasPanel).toBe(true);
      expect(layoutGuard.hasCta).toBe(true);
      expect(layoutGuard.hasToc).toBe(true);
      expect(layoutGuard.dockOverlap).toBe(false);
    });
  }

  for (const [locale, urlPath] of [
    ["zh-Hant", "/?zw_entry=home"],
    ["zh-Hans", "/zh-hans/?zw_entry=home"],
  ] as const) {
    test(`4. No Simplified/Traditional script mixing in ${locale} across key pages`, async ({ page }) => {
      test.setTimeout(90000);
      await page.addInitScript((l) => localStorage.setItem("zhaowu.display-language", l), locale);
      const routes = locale === "zh-Hans"
        ? [urlPath, "/zh-hans/serial/vol1/", "/zh-hans/member/"]
        : [urlPath, "/serial/vol1/", "/member/"];

      for (const route of routes) {
        await visitClean(page, route);
        const text = await extractVisibleCopy(page, locale);
        const mixed = findMixedScriptChars(text, locale);
        expect(mixed, `Mixed script in ${locale} on ${route}`).toEqual([]);
      }
    });
  }

  test("5. Homepage and content page openings contain zero price digits or buyout buttons", async ({ page }) => {
    test.setTimeout(90000);
    const PRICE_RE = /A\$\s?\d|\$\d+\.\d+|買斷|买断|\bBuyout\b/i;
    await page.addInitScript(() => localStorage.setItem("zhaowu.display-language", "zh-Hant"));

    for (const homePath of ["/?zw_entry=home", "/zh-hans/?zw_entry=home", "/en/?zw_entry=home"]) {
      await visitClean(page, homePath);
      const entryText = await page.locator(".wl-hero, #wl-portals").allInnerTexts();
      expect(PRICE_RE.test(entryText.join("\n")), `Price/buyout leaked on ${homePath}`).toBe(false);
    }

    for (const contentRoute of ["/serial/vol1/", "/knowledge/", "/sky-events/", "/about/"]) {
      await visitClean(page, contentRoute);
      const openingText = await page.evaluate(() => {
        const main = document.querySelector("main") || document.body;
        const header = main.querySelector("header, h1")?.closest("section, header") || main;
        return (header.textContent || "").slice(0, 600);
      });
      expect(PRICE_RE.test(openingText), `Price/buyout leaked in opening of ${contentRoute}`).toBe(false);
    }
  });
});
