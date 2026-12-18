import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../src/routes/account.tsx", import.meta.url), "utf8");

test("owner console tabs are real deep links", () => {
  assert.match(source, /function consoleViewHref\(view: ConsoleView\)/);
  assert.match(source, /view === "overview" \? "\/account" : `\/account\?view=\$\{encodeURIComponent\(view\)\}`/);
  assert.match(source, /href=\{consoleViewHref\(view\)\}/);
  assert.match(source, /window\.history\.pushState/);
  assert.match(source, /window\.addEventListener\("popstate", restoreViewFromUrl\)/);
});

test("minimal console exposes only the 4 active tabs and retires cluttered tabs", () => {
  for (const view of ["overview", "reports", "music", "settings"]) {
    assert.match(source, new RegExp(`\\["${view}",`));
  }
  for (const retired of ["articles", "images", "opening", "autopublish"]) {
    assert.doesNotMatch(source, new RegExp(`\\["${retired}",`));
  }
  assert.doesNotMatch(source, /<AutopublishPanel/);
  assert.doesNotMatch(source, /<OwnerArticleManager/);
});
