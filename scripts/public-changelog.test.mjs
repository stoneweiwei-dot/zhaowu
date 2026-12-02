import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const changelog = await readFile(new URL("../src/lib/public-changelog.ts", import.meta.url), "utf8");
const updates = await readFile(new URL("../src/routes/updates.tsx", import.meta.url), "utf8");
const gateScript = await readFile(new URL("./public-changelog-gate.mjs", import.meta.url), "utf8");
const workflow = await readFile(new URL("../.github/workflows/build.yml", import.meta.url), "utf8");
const smokeWorkflow = await readFile(new URL("../.github/workflows/production-smoke-active.yml", import.meta.url), "utf8");

test("updates page exposes the source-controlled public change history", () => {
  assert.match(changelog, /PUBLIC_CHANGELOG/);
  assert.match(changelog, /2026-10-06-public-change-log/);
  assert.match(updates, /PUBLIC_CHANGELOG/);
  assert.match(updates, /publicChangeText/);
  assert.match(updates, /data-public-changelog/);
});

test("public changelog gate script and manual/smoke CI workflows stay consistent", () => {
  assert.match(gateScript, /diff.*--name-only.*HEAD\^.*HEAD/);
  assert.match(gateScript, /src\/lib\/public-changelog\.ts/);
  assert.match(gateScript, /process\.exit\(1\)/);
  assert.match(workflow, /name:\s*Manual diagnostics/);
  assert.match(workflow, /npm run test:engine/);
  assert.match(smokeWorkflow, /fetch-depth:\s*2/);
});
