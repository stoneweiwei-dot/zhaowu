import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ownerSession from "../api/owner-session.js";

const CRON_URL = "https://zhaowu.test/api/owner-session?action=cron.autopublish";
const VALID_CRON_SECRET = "cron-secret-for-tests-0123456789";
const VALID_QUEUE_SECRET = "social-queue-secret-for-tests-0123456789abcdef";

async function withCronEnv(envOverrides, fetchImpl, run) {
  const previousEnv = {
    CRON_SECRET: process.env.CRON_SECRET,
    ZHAOWU_SOCIAL_QUEUE_SECRET: process.env.ZHAOWU_SOCIAL_QUEUE_SECRET,
  };
  const previousFetch = globalThis.fetch;

  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = fetchImpl;

  try {
    return await run();
  } finally {
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    globalThis.fetch = previousFetch;
  }
}

async function callCron(headers = {}) {
  const response = await ownerSession(new Request(CRON_URL, { method: "GET", headers }));
  return { status: response.status, body: await response.json() };
}

test("cron.autopublish returns 401 CRON_UNAUTHORIZED without a valid Bearer secret and never calls fetch", async () => {
  let fetchCalls = 0;
  const spyFetch = async () => {
    fetchCalls += 1;
    throw new Error("unexpected fetch");
  };

  await withCronEnv({ CRON_SECRET: undefined, ZHAOWU_SOCIAL_QUEUE_SECRET: undefined }, spyFetch, async () => {
    const res = await callCron();
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, { ok: false, error: "CRON_UNAUTHORIZED" });
  });

  await withCronEnv({ CRON_SECRET: "short-secret-15", ZHAOWU_SOCIAL_QUEUE_SECRET: undefined }, spyFetch, async () => {
    const res = await callCron({ Authorization: "Bearer short-secret-15" });
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, { ok: false, error: "CRON_UNAUTHORIZED" });
  });

  await withCronEnv({ CRON_SECRET: VALID_CRON_SECRET, ZHAOWU_SOCIAL_QUEUE_SECRET: undefined }, spyFetch, async () => {
    const res = await callCron({ Authorization: "Bearer wrong-secret-0123456789" });
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, { ok: false, error: "CRON_UNAUTHORIZED" });
  });

  assert.equal(fetchCalls, 0);
});

test("cron.autopublish returns 503 SOCIAL_QUEUE_NOT_CONFIGURED when queue secret is missing or short and never calls fetch", async () => {
  let fetchCalls = 0;
  const spyFetch = async () => {
    fetchCalls += 1;
    throw new Error("unexpected fetch");
  };

  for (const queueSecret of [undefined, "", "short-queue-secret-31-chars-123"]) {
    assert.ok(!queueSecret || queueSecret.length < 32);
    await withCronEnv({ CRON_SECRET: VALID_CRON_SECRET, ZHAOWU_SOCIAL_QUEUE_SECRET: queueSecret }, spyFetch, async () => {
      const res = await callCron({ Authorization: `Bearer ${VALID_CRON_SECRET}` });
      assert.equal(res.status, 503);
      assert.deepEqual(res.body, { ok: false, error: "SOCIAL_QUEUE_NOT_CONFIGURED" });
    });
  }

  assert.equal(fetchCalls, 0);
});

test("cron.autopublish returns 500 CRON_FAILED with sliced detail when settings.get rejects", async () => {
  const errorMessage = `SOCIAL_QUEUE_HTTP_502:${"x".repeat(150)}`;
  let seenAction = "";

  const failingFetch = async (_url, init) => {
    seenAction = JSON.parse(init.body).action;
    throw new Error(errorMessage);
  };

  await withCronEnv(
    { CRON_SECRET: VALID_CRON_SECRET, ZHAOWU_SOCIAL_QUEUE_SECRET: VALID_QUEUE_SECRET },
    failingFetch,
    async () => {
      const res = await callCron({ Authorization: `Bearer ${VALID_CRON_SECRET}` });
      assert.equal(seenAction, "settings.get");
      assert.equal(res.status, 500);
      assert.equal(res.body.ok, false);
      assert.equal(res.body.error, "CRON_FAILED");
      assert.ok(res.body.detail.includes("SOCIAL_QUEUE_HTTP_502"));
      assert.equal(res.body.detail, errorMessage.slice(0, 120));
    },
  );
});

test("daily autopublish workflow avoids curl -f/-fsS and prints HTTP status and response body", async () => {
  const workflow = await readFile(new URL("../.github/workflows/zhaowu-autopublish-daily.yml", import.meta.url), "utf8");
  assert.doesNotMatch(workflow, /curl\s+-f(?:sS)?\b/);
  assert.match(workflow, /curl\s+-sS\b/);
  assert.match(workflow, /-o\s+["']?\$body_file["']?/);
  assert.match(workflow, /-w\s+['"]%\{http_code\}['"]/);
  assert.match(workflow, /HTTP_CODE:\$\{?http_code\}?/);
  assert.match(workflow, /cat\s+["']?\$body_file["']?/);
});
