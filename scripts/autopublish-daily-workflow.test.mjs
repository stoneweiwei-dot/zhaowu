import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("daily autopublish workflow disables scheduled triggers while preserving manual dispatch", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/zhaowu-autopublish-daily.yml", import.meta.url),
    "utf8",
  );

  assert.doesNotMatch(workflow, /schedule:/);
  assert.doesNotMatch(workflow, /cron:/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /curl\b[\s\S]*action=cron\.autopublish/);
});
