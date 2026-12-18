import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const form = readFileSync(new URL("../src/components/analysis-form.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/components/result-page.css", import.meta.url), "utf8");

test("saved birth chart defaults to collapsed compact bar on return visits", () => {
  assert.match(form, /const \[chartExpanded, setChartExpanded\] = useState\(/);
  assert.match(form, /data-chart-expanded=\{chartExpanded \? "true" : "false"\}/);
  assert.match(form, /\{chartExpanded \? <div id="bazi-result-panel">/);
  assert.match(form, /aria-expanded=\{chartExpanded\}/);
  assert.match(form, /aria-controls="bazi-result-panel"/);
});

test("fresh birth submit expands full result while collapse never clears saved birth data", () => {
  const saveBlock = form.match(/async function saveBirthAndContinue[\s\S]*?\n  \}/)?.[0] ?? "";
  assert.match(saveBlock, /setChartExpanded\(true\)/);
  assert.doesNotMatch(form, /setChartExpanded[\s\S]{0,120}clearSharedBirthRecord/);
  assert.match(form, /className="zw-saved-chart-bar__edit"[\s\S]{0,120}setDetailsOpen\(true\)/);
});

test("compact bar provides zh-Hant, zh-Hans and English fallback labels plus sticky expanded styles", () => {
  for (const label of [
    "已保存排盤資料",
    "已保存排盘资料",
    "Saved birth chart",
    "展開排盤結果",
    "展开排盘结果",
    "Show chart result",
    "收合結果",
    "收合结果",
    "Collapse result",
    "修改／重排",
    "Edit / recast",
  ]) {
    assert.ok(form.includes(label), `missing label: ${label}`);
  }
  assert.match(form, /locale === "zh-Hant"[\s\S]*?locale === "zh-Hans"[\s\S]*?Saved birth chart/);
  assert.match(css, /\.zw-saved-chart-bar\b/);
  assert.match(css, /\.zw-saved-chart-bar\.is-expanded[\s\S]*?position:\s*sticky/);
  assert.match(css, /\.zw-saved-chart-bar__actions > button[\s\S]*?border-radius:\s*999px/);
});
