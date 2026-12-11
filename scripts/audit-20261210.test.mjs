import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("#2 pricing uses Song card CTA buttons while keeping free chart (red) and system unlock (green)", () => {
  const pricing = read("src/routes/pricing.tsx");
  const spec = read("docs/ZHAOWU-SONG-AESTHETIC-FRAMEWORK.md");
  const skinsFull = read("src/theme-skins-full.css");
  assert.match(pricing, /bg-cinnabar/);
  assert.match(pricing, /data-pricing-primary-cta/);
  assert.match(pricing, /bg-pine/);
  assert.match(pricing, /rounded-xl/);
  assert.match(skinsFull, /\[data-pricing-page\] a\[data-pricing-primary-cta\]\.bg-cinnabar/);
  assert.match(spec, /紅＝排盤入口、綠＝購買/);
});

test("#3 homepage almanac spotlight no longer clips preview at 790px", () => {
  const wulingCss = read("src/wuling-home.css");
  assert.doesNotMatch(wulingCss, /\.wl-almanac-spot__preview\s*\{[^}]*max-height:\s*790px/);
  assert.doesNotMatch(wulingCss, /\.wl-almanac-spot__preview\s*\{[^}]*overflow:\s*hidden/);
});

test("#4 unconfirmed/failed location falls back cleanly to Sydney without Los Angeles or Intl timezone guess", () => {
  const spotlight = read("src/components/home-almanac-spotlight.tsx");
  const widget = read("src/components/daily-almanac-widget.tsx");
  assert.match(spotlight, /Sydney/);
  assert.doesNotMatch(spotlight, /Intl\.DateTimeFormat\(\)\.resolvedOptions\(\)\.timeZone/);
  assert.match(widget, /return locale === "en" \? "Sydney" : "悉尼"/);
});

test("#5 & #7 & #27 footer exposes single official release without git hash, no header strip, and hides guest owner sign-in", () => {
  const shell = read("src/components/site-shell.tsx");
  const adminRoute = read("src/routes/admin.tsx");
  assert.doesNotMatch(shell, /data-site-status-strip/);
  assert.match(shell, /data-footer-status-strip/);
  assert.doesNotMatch(shell, /data-owner-login-entry/);
  assert.doesNotMatch(shell, /Current deployment|目前部署編號/);
  assert.match(adminRoute, /createFileRoute\("\/admin"\)/);
});

test("#6 dates use unified YYYY-MM-DD / MM-DD separators cleanly", () => {
  const board = read("src/components/almanac-ink-board.tsx");
  const widget = read("src/components/daily-almanac-widget.tsx");
  const shell = read("src/components/site-shell.tsx");
  assert.match(board, /padStart\(2,\s*"0"\)\}-\$\{String\(now\.getDate\(\)\)\.padStart\(2,\s*"0"\)/);
  assert.match(widget, /now\.getFullYear\(\)\}-\{String\(now\.getMonth\(\) \+ 1\)\.padStart\(2,\s*"0"\)\}-\{String\(now\.getDate\(\)\)\.padStart\(2,\s*"0"\)/);
  assert.match(shell, /formatIsoDate/);
});

test("#8 & #12 English homepage seal avoids Chinese seal text and wraps micro-seal cleanly", () => {
  const home = read("src/components/painted-home.tsx");
  const wulingCss = read("src/wuling-home.css");
  assert.match(home, /zw-season-mark--en/);
  assert.match(wulingCss, /\.zw-season-mark--en/);
});

test("#9 /about opening header uses balanced two-column desktop grid", () => {
  const aboutCss = read("src/about-zhaowu.css");
  const aboutTsx = read("src/routes/about.tsx");
  assert.match(aboutCss, /\.zw-about-opening\s*\{/);
  assert.match(aboutCss, /grid-template-columns:\s*minmax\(0,\s*7fr\)\s+minmax\(0,\s*5fr\)/);
  assert.match(aboutTsx, /zw-about-opening-meta/);
});

test("#10 specialist systems include scope clarity note on /ziwei and /numerology", () => {
  const page = read("src/components/specialist-system-page.tsx");
  assert.match(page, /data-specialist-empty-scope/);
});

test("#11 & #29 /wutong-study keeps all 4 journey nav items and active current indicator", () => {
  const journeyNav = read("src/components/journey-navigation.tsx");
  const journeyCss = read("src/journey-navigation.css");
  const wutong = read("src/routes/wutong-study.tsx");
  assert.doesNotMatch(journeyNav, /isWutongStudy/);
  assert.match(journeyCss, /aria-current=page/);
  assert.match(wutong, /seal-border/);
});

test("#13 /hepan inputs use symmetric minmax(0, 1fr) two-column grids", () => {
  const hepanCss = read("src/components/hepan-page.css");
  assert.match(hepanCss, /repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(hepanCss, /\.hepan-person\s*\{[^}]*min-width:\s*0/);
});

test("#15 / 2B mask copy uses 今日人格面相 and Persona", () => {
  const board = read("src/components/almanac-ink-board.tsx");
  const widget = read("src/components/daily-almanac-widget.tsx");
  const paidProfile = read("src/components/personal-paid-profile.tsx");
  const chrome = read("src/lib/customer-chrome.ts");
  for (const src of [board, widget, paidProfile]) {
    assert.match(src, /今日人格面相/);
    assert.doesNotMatch(src, /Persona mask/);
  }
  assert.match(chrome, /"Persona":/);
  assert.doesNotMatch(chrome, /"Persona mask":/);
});

test("#16 empty music panel and controls stay hidden when no tracks exist", () => {
  const music = read("src/components/background-music.tsx");
  const dock = read("src/components/site-utility-dock.tsx");
  assert.match(music, /hideEmptyState = hasLoaded && !loading && !tracks\.length/);
  assert.match(dock, /!musicEmpty/);
});

test("#17 dead visitor theme picker does not render without available themes", () => {
  const shell = read("src/components/site-shell.tsx");
  assert.match(shell, /policyReady && visitorOptions\.size > 0/);
});

test("#18 & #22 & 2A serial vol1 uses middle dot, eyebrow copy, and Traditional Chinese note on zh-Hans", () => {
  const novelVol1 = read("src/lib/novel-vol1.ts");
  const serial = read("src/routes/serial.vol1.tsx");
  assert.match(novelVol1, /SERIES_TITLE\s*=\s*"《九天破妄記》·卷一"/);
  assert.match(serial, /ZHAOWU · SERIAL/);
  assert.match(serial, /data-serial-script-note/);
  assert.match(serial, /本作正文以繁体呈现/);
});

test("#19 switcher button distinguishes active language and homepage pill uses dark green highlight", () => {
  const switcher = read("src/components/language-switcher.tsx");
  const wulingCss = read("src/wuling-home.css");
  assert.match(switcher, /value === "zh-Hant" \? "繁體" : value === "zh-Hans" \? "简体" : value === "en" \? "EN"/);
  assert.match(wulingCss, /background:\s*#205b50\s*!important/);
});

test("#24 Sky portal tile replaces nebula background with misty lotus boat painting", () => {
  const homeTree = read("src/components/home-tree.tsx");
  assert.doesNotMatch(homeTree, /cosmic-nebula\.webp/);
  assert.match(homeTree, /moon-lotus-boat-art\.webp/);
});

test("#26 Mythic Atlas hero painting fits column flush with top-centered framing", () => {
  const mythicCss = read("src/routes/mythic-atlas.css");
  assert.match(mythicCss, /\.huangquan \.hq-hero>\.hq-plate img\{width:100%;height:100%;object-fit:cover/);
});
