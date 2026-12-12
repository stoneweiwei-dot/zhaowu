import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const source = (path) => readFile(new URL(path, root), "utf8");

test("homepage renders five uniform illustrated portal cards with zero duplicate destinations", async () => {
  const home = await source("src/routes/index.tsx");

  const painted = await source("src/components/painted-home.tsx");
  assert.match(painted, /id="wl-portals"/);
  const cards = painted.match(/id="wl-portals"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.equal([...cards.matchAll(/key: '/g)].length, 5);
  assert.doesNotMatch(cards, /'#birth-form'/);
  assert.match(cards, /'\/sample-report'[\s\S]*'\/serial\/vol1\/ch01', t\('九天破妄記'[\s\S]*'\/serial\/vol1', t\('章節目錄'[\s\S]*'\/sky-events'[\s\S]*'\/wutong-study'[\s\S]*'\/pricing', t\('命書價目'/);
  assert.match(cards, /'\/home-tiles\/serial-jiutian\.webp'/);
  assert.match(home, /activeSection === null && <PaintedHome/);
  assert.match(painted, /data-home-birth-entry[\s\S]*?<AnalysisForm \/>/);
  const form = await source("src/components/analysis-form.tsx");
  assert.match(form, /<JourneySteps/);
  assert.doesNotMatch(home, /data-home-steps/);
  assert.match(home, /<AnalysisForm \/>/);
  assert.doesNotMatch(painted, /<HomeTree/);
  assert.match(home, /type Section = "form" \| "today" \| "quiz" \| "notes"/);

  // Dedicated view switching condition
  assert.match(home, /activeSection === "today"/);
  assert.match(home, /activeSection === "form"/);
  assert.match(home, /activeSection === "quiz"/);
  assert.match(home, /activeSection === "notes"/);

  // Dedicated today guide view
  assert.match(home, /id="home-today-guide"/);
  assert.match(home, /LazyDailyAlmanacWidget/);
  assert.match(home, /LazySkyEventsHomeSection/);
});

test("homepage provides dedicated subview topbar with return-to-home action", async () => {
  const home = await source("src/routes/index.tsx");

  // Subview header and back button
  assert.match(home, /data-subview-header/);
  assert.match(home, /data-subview-back/);
  assert.match(home, /onClick=\{returnToHome\}/);

  // returnToHome resets activeSection and clears hash smoothly
  assert.match(home, /const returnToHome = \(\) => \{/);
  assert.match(home, /setActiveSection\(null\)/);
  assert.match(home, /window\.history\.pushState\(null, "", window\.location\.pathname\)/);
});

test("homepage supports direct hash routing and hashchange events for the four home subviews", async () => {
  const home = await source("src/routes/index.tsx");

  // Hash mappings
  assert.match(home, /BIRTH_HASHES = \[/);
  assert.match(home, /"#birth-form"/);
  assert.match(home, /TODAY_HASHES = \[/);
  assert.match(home, /"#today"/);
  assert.match(home, /QUIZ_HASHES = \[/);
  assert.match(home, /"#quiz"/);
  assert.match(home, /NOTES_HASHES = \[/);
  assert.match(home, /"#notes"/);

  // Window hashchange listener registration and cleanup
  assert.match(home, /window\.addEventListener\("hashchange", fromHash\)/);
  assert.match(home, /window\.removeEventListener\("hashchange", fromHash\)/);
});

test("result view enforces 3-part free report boundary and embeds paid destiny book unlock gateway", async () => {
  const resultView = await source("src/components/result-view.tsx");

  // Free report boundary: direct verdict + action guide + technical evidence
  assert.match(resultView, /data-technical-evidence/);
  assert.match(resultView, /data-destiny-unlock-gate/);

  // 2026-10-10 business decision: the quick tier is no longer sold — it is
  // a standing new-user welcome gift, so it has no purchase button and no
  // price card. 2026-10-11 owner decision: the home result sells only the
  // BaZi book; the 全六盤 bundle option is removed from the home page, and a
  // server-verified owner session sees a free-access note instead of buttons.
  assert.match(resultView, /新用戶的福利|新用户的福利|New-user welcome gift/);
  assert.doesNotMatch(resultView, /handleUnlock\("quick"\)/);
  assert.match(resultView, /REPORT_ACCESS_PRODUCTS\.system\.price/);
  assert.doesNotMatch(resultView, /REPORT_ACCESS_PRODUCTS\.bundle\.price/);
  assert.match(resultView, /handleUnlock\("system"\)/);
  assert.doesNotMatch(resultView, /handleUnlock\("bundle"\)/);
  assert.doesNotMatch(resultView, /全六盤典藏|6 Systems Bundle/);
  assert.match(resultView, /data-owner-free-access/);

  // Free/paid boundary description
  assert.match(resultView, /十年大運|十年大运/);
  assert.match(resultView, /流年逐月/);
  assert.match(resultView, /神煞星曜/);
  assert.match(resultView, /五音/);
});
