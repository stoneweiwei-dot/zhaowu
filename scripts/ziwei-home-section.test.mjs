import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('紫微保留内部独立页面与引擎，但首页只交付单一综合报告', async () => {
  const [home, route, unified] = await Promise.all([
    read('../src/routes/index.tsx'),
    read('../src/routes/ziwei.tsx'),
    read('../src/components/unified-birth-report.tsx'),
  ]);
  assert.doesNotMatch(home, /ZiweiHomeFeature/);
  assert.doesNotMatch(home, /to: "\/ziwei"|紫微斗數|紫微斗数/);
  assert.match(unified, /buildZiweiReading/);
  assert.match(route, /createFileRoute\("\/ziwei"\)/);
});

test('紫微页面公开基本盘并通过报告入口呈现解读', async () => {
  const [route, page, chart, chartCss, engine, summary] = await Promise.all([
    read('../src/routes/ziwei.tsx'),
    read('../src/components/specialist-system-page.tsx'),
    read('../src/components/specialist-chart.tsx'),
    read('../src/specialist-chart.css'),
    read('../src/lib/ziwei/horoscope.ts'),
    read('../src/lib/ziwei/plain-summary.ts'),
  ]);
  assert.match(route, /createFileRoute\("\/ziwei"\)/);
  assert.match(route, /SpecialistSystemPage/);
  assert.match(route, /id="ziwei"/);
  assert.match(page, /id === "ziwei"\) return buildZiweiReading\(birth, locale\)/);
  assert.match(page, /reading\?\.chart \? <SpecialistChart chart=\{reading\.chart\} locale=\{locale\} \/> : null/);
  assert.match(page, /<ReportAccessGate/);
  assert.match(page, /reading\.sections\.map\(/);
  assert.match(chart, /data-natal-chart="ziwei"/);
  assert.match(chart, /className="zw-ziwei-grid"/);
  assert.match(chartCss, /\.zw-ziwei-grid/);
  assert.match(chartCss, /@media\s*\(max-width:\s*560px\)/);
  assert.doesNotMatch(page, /排盤事實已鎖定版本|排盘事实已锁定版本|Calculation facts are version-locked|productionReady=false/);
  assert.match(summary, /zhaowu_ziwei_plain_summary_v1/);
  assert.match(summary, /internalEvidence/);
  assert.match(engine, /import \{ ZIWEI_ENGINE_READINESS \} from '\.\/profiles'/);
  assert.match(engine, /productionReady:\s*ZIWEI_ENGINE_READINESS\.calculationDataReady/);
  assert.match(engine, /calculationDataReady:\s*ZIWEI_ENGINE_READINESS\.calculationDataReady/);
  assert.match(engine, /primarySourceComplete:\s*ZIWEI_ENGINE_READINESS\.primarySourceComplete/);
  assert.match(engine, /1ba89cca577c6d5d46754d6f49b6b51467c577d1/);
});
