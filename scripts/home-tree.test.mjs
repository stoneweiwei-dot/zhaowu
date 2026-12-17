import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const source = (path) => readFile(new URL(path, root), "utf8");

test("home tiles link directly to the sky and the full study guide", async () => {
  const tree = await source("src/components/home-tree.tsx");
  for (const name of ["我的命盤", "五行流轉", "五行流转", "Five Elements Flow", "趣味測驗", "文章與畫集", "我的命盘", "趣味测验", "文章与画集", "My chart", "Quizzes", "Articles & galleries"]) assert.ok(tree.includes(name), name);
  for (const child of ["開始免費排盤", "看範例報告", "我的報告", "人生十章對照", "五行", "尋仙緣", "找原型", "看近況", "看畫集", "命理知識", "幽明萬象錄", "三界異聞錄", "最新更新", "關於昭梧"]) assert.ok(tree.includes(child), child);
  const home = await source("src/components/painted-home.tsx");
  assert.ok(home.includes("['/#sky-events', t('今日星象','今日星象','Today’s sky')"));
  assert.ok(home.includes("['/wutong-study', t('命理知識','命理知识','Chinese Astrology')"));
  assert.doesNotMatch(tree, /ph-tree-next|openId/);
  assert.doesNotMatch(tree, /從哪裡開始/);
  const hub = await source("src/routes/wutong-study.tsx");
  assert.match(hub, /homeTree\(t, engineLocaleFor\(language\)\)\.map/);
  assert.match(hub, /group\.children\.map/);
  const { QUIZ_CATALOG } = await import("../src/lib/quiz-catalog.ts");
  const hrefs = [
    ...[...tree.matchAll(/href: '([^']+)'/g)].map(match => match[1]),
    ...[...tree.matchAll(/quizLeaf\('([^']+)'\)/g)].map(match => QUIZ_CATALOG.find(q => q.id === match[1]).href),
  ];
  assert.deepEqual(hrefs.sort(), [
    "/sample-report",
    "/hepan",
    "/history",
    "/soul-chapters",
    "/#sky-events",
    "/knowledge/five-elements-tone-qi",
    "/fun-tests?test=element",
    "/quiz/five-element-overdrive",
    "/tea-guardian",
    "/quiz/divine-affinity",
    "/quiz/cultivation-destiny",
    "/fun-tests?test=animal",
    "/fun-tests/earth-online",
    "/quiz/six-realms",
    "/brand-archetypes.html",
    "/knowledge",
    "/knowledge/benming-gua",
    "/knowledge/qingyin-jingxin",
    "/mythic-atlas/",
    "/guaili-luanshen",
    "/updates",
    "/about",
    "/bajinggong",
  ].sort());
});

test("each section groups its exact links and actions under localized task labels", async () => {
  const tree = await source("src/components/home-tree.tsx");
  const expected = [
    ["form","start",["開始排盤","开始排盘","Start a chart"],["form","/sample-report","/hepan"]],
    ["form","reports",["建立命書","建立命书","Build a destiny book"],["/history","/soul-chapters"]],
    ["wuxing","today-guide",["查今日","查今日","Check today"],["/#sky-events"]],
    ["wuxing","element-lore",["尋五行","寻五行","Explore the elements"],["/knowledge/five-elements-tone-qi","quiz","/tea-guardian"]],
    ["quiz","myth",["尋仙緣","寻仙缘","Explore divine ties"],["/quiz/divine-affinity","/quiz/cultivation-destiny"]],
    ["quiz","archetypes",["找原型","找原型","Find an archetype"],["/fun-tests?test=animal","/brand-archetypes.html"]],
    ["quiz","habits",["看近況","看近况","Check in"],["/fun-tests/earth-online","/quiz/six-realms","/fun-tests?test=element","/quiz/five-element-overdrive"]],
    ["notes","reading",["讀文章","读文章","Browse readings"],["/knowledge","/knowledge/benming-gua","/knowledge/qingyin-jingxin","/guaili-luanshen"]],
    ["notes","galleries",["看畫集","看画集","View galleries"],["/mythic-atlas/","/bajinggong"]],
    ["notes","site",["認識昭梧","认识昭梧","Explore ZHAOWU"],["/about","/updates"]],
  ];
  const actual = [];
  for (const section of tree.matchAll(/^      id: '([^']+)',\r?\n([\s\S]*?)^    \},/gm)) {
    for (const group of section[2].matchAll(/id: '([^']+)', title: t\('([^']+)', '([^']+)', '([^']+)'\),\r?\n\s+hint: t\('[^']+', '[^']+', '[^']+'\),[\s\S]*?children: \[([\s\S]*?)\r?\n          \]/g)) {
      const { QUIZ_CATALOG } = await import("../src/lib/quiz-catalog.ts");
      const targets = [...group[5].matchAll(/(?:href|section): '([^']+)'|quizLeaf\('([^']+)'\)/g)].map(match => match[1] ?? QUIZ_CATALOG.find(q => q.id === match[2]).href);
      actual.push([section[1], group[1], group.slice(2, 5), targets]);
    }
  }
  assert.deepEqual(actual, expected);
  assert.match(tree, /section: 'quiz', title: t\('五行香氣譜', '五行香气谱', 'Scent map'\)/);
  for (const title of ["五行五色、五音與五氣", "七題找到適合的茶"]) assert.ok(tree.includes(title), title);
  const { QUIZ_CATALOG } = await import("../src/lib/quiz-catalog.ts");
  for (const id of ["element", "five-element-overdrive"]) assert.ok(QUIZ_CATALOG.find(q => q.id === id).text["zh-Hant"].title.includes("五行"), id);
});

test("tree lists only public pages, never gated professional routes", async () => {
  const tree = await source("src/components/home-tree.tsx");
  for (const gated of ["/ziwei", "/qizheng", "/astrology", "/indian-astrology", "/numerology", "/yizhangjing", "/tianji"]) {
    assert.ok(!tree.includes(`'${gated}`), `${gated} must not be linked from the public tree`);
  }
});

test("painted home uses direct tiles and no longer shows the jade dragon", async () => {
  const home = await source("src/components/painted-home.tsx");
  assert.doesNotMatch(home, /<HomeTree/);
  assert.doesNotMatch(home, /ph-scroll-panels|ph-guide-panel|sc-entry-strip/, "duplicate home portals stay inside the homepage tree");
  assert.doesNotMatch(home, /zw-bajinggong-feature|\/bajinggong/);
  assert.doesNotMatch(home, /青玉小龍|青玉小龙|jade dragon/i);
  assert.doesNotMatch(home, /reference-comic-dragons|zhaowu-dragon-lake/);
  assert.doesNotMatch(home, /觀世錄|观世录/, "obscure entrance name must not be a top-level label");
});

test("grouped destinations retain every existing thumbnail and the Bajinggong painting", async () => {
  const tree = await source("src/components/home-tree.tsx");
  assert.match(tree, /ph-tree-tiles/);
  assert.match(tree, /ph-tree-tile/);
  const thumbs = tree.match(/thumb: '[^']+'/g) || [];
  assert.equal(thumbs.length, 14, `expected 14 tile thumbs, found ${thumbs.length}`);
  for (const path of ["/bajinggong/01-hanhai-cangming.webp", "/articles/list-thumbs/five-elements-as-movement.webp", "/home-tiles/quiz-who.webp", "/home-tiles/quiz-state.webp", "/home-tiles/quiz-brand.webp", "/home-tiles/sample-report.webp", "/home-tiles/my-reports.webp", "/home-tiles/knowledge-basics.webp", "/home-tiles/mythic-atlas.webp", "/home-tiles/guaili.webp", "/home-tiles/updates.webp", "/home-tiles/about.webp", "/images/soul-chapters/zh/volume-1.webp", "/theme-skins/moon-lotus-boat-art.webp"]) assert.ok(tree.includes(path), path);
  assert.match(tree, /loading="lazy"/);
});
