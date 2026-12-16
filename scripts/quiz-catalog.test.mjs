import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { QUIZ_CATALOG } from "../src/lib/quiz-catalog.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("home Explore cards derive from the single catalog in all three languages (dedup 5A)", async () => {
  const home = await read("src/routes/index.tsx");
  assert.match(home, /QUIZ_CATALOG\.find/);
  for (const quiz of QUIZ_CATALOG) {
    assert.ok(home.includes(`"${quiz.id}"`), `${quiz.id} missing from the home quiz order`);
    assert.ok(!home.includes(`href: "${quiz.href}"`), `${quiz.href} must not be hard-coded on the home page again`);
  }
  for (const locale of ["zh-Hant", "zh-Hans", "en"]) assert.ok(home.includes(`homeQuizCards("${locale}"`), `home cards missing ${locale}`);
});

test("wutong-study quiz leaves derive from the same catalog", async () => {
  const tree = await read("src/components/home-tree.tsx");
  assert.match(tree, /QUIZ_CATALOG\.find/);
  for (const quiz of QUIZ_CATALOG) assert.ok(tree.includes(`quizLeaf('${quiz.id}')`), `${quiz.id} missing from home-tree`);
});

test("the /fun-tests hub lists every non-inline quiz from the catalog", async () => {
  const hub = await read("src/routes/fun-tests.tsx");
  assert.match(hub, /QUIZ_CATALOG\.filter\(\(quiz\) => !quiz\.inline\)/);
  assert.match(hub, /data-quiz-hub/);
});
