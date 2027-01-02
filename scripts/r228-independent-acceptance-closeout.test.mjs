import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const source = (path) => readFile(new URL(path, root), "utf8");
const { analyzeLife } = await import("../src/lib/actions.ts");
const { buildComplexDeterministicAnswer } = await import("../src/lib/report/complex-reasoning.ts");
const { FEATURED_CITIES } = await import("../src/lib/bazi/cities.ts");

test("acceptance: fixed offer questions lead with a plain stay-or-go verdict", async () => {
  const result = await analyzeLife({
    data: {
      question: "老闆說可能升我但薪水不變，我又有另一個 offer，留還是走？",
      locale: "zh-Hant",
      year: 1988, month: 10, day: 4, hour: 4, minute: 40,
      timeUnknown: false, gender: "male", relation: "unset",
      city: FEATURED_CITIES[0], liveCity: null, ziPolicy: "midnight", useTrueSolar: false,
    },
  });
  const answer = buildComplexDeterministicAnswer(result);
  assert.ok(answer);
  assert.match(answer.verdict, /^先留，不急著走。/);
  assert.ok(answer.comparison);
  assert.doesNotMatch(answer.verdict, /日主|月令|格局|十神|用神|身強|身弱/);

  const reasoning = await source("src/lib/report/complex-reasoning.ts");
  const view = await source("src/components/result-view.tsx");
  assert.match(reasoning, /先留，不急着走/);
  assert.match(reasoning, /Stay for now; do not move yet/);
  assert.match(view, /lockDeterministicVerdict = Boolean\(complexRule\?\.comparison\)/);
  assert.match(view, /if \(petDecision \|\| lockDeterministicVerdict\) return/);
  assert.match(view, /data-decision-verdict/);
});

test("acceptance: Full Destiny Book keeps six pure Ziping chapters and the rest note", async () => {
  const report = await source("src/components/unified-birth-report.tsx");
  const paid = await source("src/lib/bazi/paid-reading.ts");
  const order = ["basis", "structure", "balance", "dayPillar", "timing", "practice"].map(key => paid.indexOf(`key: "${key}"`));
  order.forEach((index, i) => assert.ok(index >= 0, `missing chapter ${i + 1}`));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(report, /buildBaziPaidReading/);
  assert.match(report, /sections\.map[\s\S]*<h4>\{paidReading\.bodyStageTitle\}<\/h4>/);
  assert.match(paid, /作息與身心負荷提醒/);
});

test("acceptance: each chapter has its own existing comic illustration", async () => {
  const report = await source("src/components/unified-birth-report.tsx");
  assert.doesNotMatch(report, /ComicMascot|ComicSceneArt/);
  assert.match(report, /sections\.map\(\(section, index\)[\s\S]*data-comic-scene=\{index \+ 1\}[\s\S]*story-v2\/scene-\$\{index \+ 1\}\.webp/);
});

test("acceptance: Notes views call the real RPC once per article per tab session while hiding the public view count badge", async () => {
  const section = await source("src/components/life-view-home-section.tsx");
  const views = await source("src/lib/life-view-views.ts");
  assert.match(views, /rpc\/increment_life_view_article_view/);
  assert.match(views, /p_article_id: articleId/);
  assert.match(section, /countedThisVisit\.current\.has\(articleId\)/);
  assert.match(section, /window\.sessionStorage\.getItem\(key\)/);
  assert.match(section, /window\.sessionStorage\.setItem\(key, "1"\)/);
  assert.match(section, /if \(isOpen \|\| !shouldCountArticleOpen\(articleId\)\) return/);
  assert.match(section, /incrementLifeViewCount\(articleId\)/);
  assert.doesNotMatch(section, /data-life-view-count/);
  assert.doesNotMatch(section, /viewsLabel\(article\.id\)/);
});
