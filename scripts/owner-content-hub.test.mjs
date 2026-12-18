import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const consolePage = source("src/routes/account.tsx");
const overview = source("src/components/owner/console-overview.tsx");
const music = source("src/components/owner-background-music-manager.tsx");
const root = source("src/routes/__root.tsx");

test("owner console shows four minimal single-level sections", () => {
  assert.match(consolePage, /後台主要分類/);
  for (const label of ["站況", "報告與優惠", "背景音樂", "外觀與安全"]) {
    assert.ok(consolePage.includes(label), `missing minimal owner navigation: ${label}`);
  }
  assert.match(consolePage, /data-owner-console-minimal="true"/);
});

test("music upload has a dedicated deep link and the existing owner portal still mounts", () => {
  assert.match(consolePage, /"music"/);
  assert.match(consolePage, /id="console-panel-music"/);
  assert.match(consolePage, /hidden=\{consoleView !== "music"\}/);
  assert.match(consolePage, /data-owner-music-slot/);
  assert.match(root, /<OwnerBackgroundMusicManager \/>/);
  assert.match(music, /data-owner-music-slot/);
  assert.match(music, /uploadOwnerMusic\(/);
  assert.match(overview, /onNavigate\("music"\)/);
});

test("overview fetches real health endpoints and keeps /gallery as secondary link", () => {
  assert.match(overview, /fetchJsonSafe\("\/release\.json"\)/);
  assert.match(overview, /fetchJsonSafe\("\/api\/zhaowu-doctor"\)/);
  assert.match(overview, /fetchJsonSafe\("\/api\/owner-music"\)/);
  assert.match(overview, /fetchJsonSafe\("\/api\/owner-data\?view=site-skin"\)/);
  assert.match(overview, /to="\/gallery"/);
});
