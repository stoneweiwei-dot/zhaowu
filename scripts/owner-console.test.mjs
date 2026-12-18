import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import {
  handleConsoleAssign,
  handleConsoleAuth,
  handleConsoleDecide,
  handleConsoleGet,
  resetConsoleAuthFailuresForTest,
} from "../lib/owner-console.js";
import { OWNER_COOKIE, ownerCookieValue } from "../lib/owner-session-cookie.js";

const ORIGIN = "https://zhao-wu.com";
const OWNER_KEY = "test-owner-console-secret-key";
const WEBHOOK_URL = "https://grok-webhook.example/ops";
const WEBHOOK_SECRET = "webhook-hmac-secret-0123456789";
const CARD_ID = "00000000-0000-4000-8000-000000001351";

const BASE_ENV = {
  ZHAOWU_OWNER_KEY_SHA256: createHash("sha256").update(OWNER_KEY, "utf8").digest("hex"),
  ZHAOWU_OWNER_BRIDGE_SECRET: "bridge-secret-for-ops-console-tests-012345",
  ZHAOWU_OWNER_ALLOWED_ORIGINS: ORIGIN,
  SUPABASE_URL: "https://gyisxbkjzvdretbqzeuw.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
};

beforeEach(() => {
  resetConsoleAuthFailuresForTest();
});

function ownerCookieHeader(env = BASE_ENV) {
  return `${OWNER_COOKIE}=${encodeURIComponent(ownerCookieValue(OWNER_KEY, { env }))}`;
}

test("GET /api/owner/console rejects unauthenticated and invalid key requests with 401 and no-store", async () => {
  const noAuthReq = new Request(`${ORIGIN}/api/owner/console`, { method: "GET" });
  const noAuthRes = await handleConsoleGet(noAuthReq, undefined, { env: BASE_ENV });
  assert.equal(noAuthRes.status, 401);
  assert.equal(noAuthRes.headers.get("cache-control"), "no-store");

  const badKeyReq = new Request(`${ORIGIN}/api/owner/console`, {
    method: "GET",
    headers: { "x-owner-key": "wrong-key-value" },
  });
  const badKeyRes = await handleConsoleGet(badKeyReq, undefined, { env: BASE_ENV });
  assert.equal(badKeyRes.status, 401);
});

test("GET /api/owner/console accepts cookie or x-owner-key and returns sorted team + cards", async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).includes("/rest/v1/ai_team_status")) {
      return new Response(
        JSON.stringify([
          { id: "chatgpt", display_name: "ChatGPT", role: "分析", status: "idle", updated_at: "2026-12-19T00:00:00Z" },
          { id: "baize", display_name: "白澤仙君", role: "總管／派工", status: "running", updated_at: "2026-12-19T01:00:00Z" },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(
      JSON.stringify([
        { id: "00000000-0000-4000-8000-000000000002", title: "已決議卡", status: "approved", created_at: "2026-12-19T02:00:00Z" },
        { id: CARD_ID, title: "PR #1351", status: "pending", created_at: "2026-12-18T12:00:00Z" },
      ]),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const keyReq = new Request(`${ORIGIN}/api/owner/console`, {
    method: "GET",
    headers: { "x-owner-key": OWNER_KEY },
  });
  const keyRes = await handleConsoleGet(keyReq, undefined, { env: BASE_ENV, fetchImpl: mockFetch, now: Date.UTC(2026, 11, 19, 0, 0, 0) });
  assert.equal(keyRes.status, 200);
  assert.equal(keyRes.headers.get("cache-control"), "no-store");
  const keyBody = await keyRes.json();
  assert.equal(keyBody.ok, true);
  assert.equal(keyBody.team[0].id, "baize");
  assert.equal(keyBody.cards[0].id, CARD_ID);
  assert.equal(keyBody.updatedAt, "2026-12-19T00:00:00.000Z");
  assert.equal(calls.length, 2);

  const cookieReq = new Request(`${ORIGIN}/api/owner/console`, {
    method: "GET",
    headers: { cookie: ownerCookieHeader() },
  });
  const cookieRes = await handleConsoleGet(cookieReq, undefined, { env: BASE_ENV, fetchImpl: mockFetch });
  assert.equal(cookieRes.status, 200);
});

test("GET /api/owner/console returns tables_missing when Supabase tables do not exist", async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({ code: "PGRST205", message: "Could not find the table 'public.ai_team_status' in the schema cache" }),
      { status: 404, headers: { "Content-Type": "application/json" } },
    );
  const req = new Request(`${ORIGIN}/api/owner/console`, {
    method: "GET",
    headers: { cookie: ownerCookieHeader() },
  });
  const res = await handleConsoleGet(req, undefined, { env: BASE_ENV, fetchImpl: mockFetch });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.error, "tables_missing");
  assert.equal(body.message, "資料表尚未建立");
});

test("POST /api/owner/console/auth enforces same-origin, sets HttpOnly cookie, and rate-limits failures", async () => {
  const crossOriginReq = new Request(`${ORIGIN}/api/owner/console/auth`, {
    method: "POST",
    headers: { origin: "https://evil.example", host: "zhao-wu.com", "content-type": "application/json" },
    body: JSON.stringify({ key: OWNER_KEY }),
  });
  assert.equal((await handleConsoleAuth(crossOriginReq, undefined, { env: BASE_ENV })).status, 403);

  for (let i = 0; i < 8; i++) {
    const badReq = new Request(`${ORIGIN}/api/owner/console/auth`, {
      method: "POST",
      headers: { origin: ORIGIN, host: "zhao-wu.com", "cf-connecting-ip": "198.51.100.42", "content-type": "application/json" },
      body: JSON.stringify({ key: "bad-key-attempt" }),
    });
    const badRes = await handleConsoleAuth(badReq, undefined, { env: BASE_ENV, now: 1_000_000 + i });
    assert.equal(badRes.status, 401);
  }

  const rateLimitedReq = new Request(`${ORIGIN}/api/owner/console/auth`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", "cf-connecting-ip": "198.51.100.42", "content-type": "application/json" },
    body: JSON.stringify({ key: OWNER_KEY }),
  });
  const rateRes = await handleConsoleAuth(rateLimitedReq, undefined, { env: BASE_ENV, now: 1_001_000 });
  assert.equal(rateRes.status, 429);

  const okReq = new Request(`${ORIGIN}/api/owner/console/auth`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", "cf-connecting-ip": "198.51.100.99", "content-type": "application/json" },
    body: JSON.stringify({ key: OWNER_KEY }),
  });
  const okRes = await handleConsoleAuth(okReq, undefined, { env: BASE_ENV });
  assert.equal(okRes.status, 200);
  const setCookie = okRes.headers.get("set-cookie") || "";
  assert.match(setCookie, /^__Host-zhaowu_owner_session=/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /Secure/);
  assert.match(setCookie, /SameSite=Lax/);
});

test("POST /api/owner/console/decide updates Supabase and returns webhook_env_not_configured when unset", async () => {
  const unauthReq = new Request(`${ORIGIN}/api/owner/console/decide`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", "content-type": "application/json" },
    body: JSON.stringify({ card_id: CARD_ID, action: "approve" }),
  });
  assert.equal((await handleConsoleDecide(unauthReq, undefined, { env: BASE_ENV })).status, 401);

  let patchPayload = null;
  const mockFetch = async (_url, init) => {
    patchPayload = JSON.parse(String(init?.body || "{}"));
    return new Response(
      JSON.stringify([{
        id: CARD_ID,
        title: "PR #1351 昭梧排盤結果區折疊收合優化",
        status: patchPayload.status,
        decided_at: patchPayload.decided_at,
        decided_by: patchPayload.decided_by,
        result_note: patchPayload.result_note,
      }]),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const req = new Request(`${ORIGIN}/api/owner/console/decide`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", cookie: ownerCookieHeader(), "content-type": "application/json" },
    body: JSON.stringify({ card_id: CARD_ID, action: "approve", note: "可合併" }),
  });
  const res = await handleConsoleDecide(req, undefined, { env: BASE_ENV, fetchImpl: mockFetch, now: Date.UTC(2026, 11, 19, 2, 0, 0) });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.webhook_sent, false);
  assert.equal(body.reason, "webhook_env_not_configured");
  assert.equal(patchPayload.status, "approved");
  assert.equal(patchPayload.decided_by, "stone");
  assert.equal(patchPayload.result_note, "可合併");
});

test("POST /api/owner/console/decide signs and forwards webhook when GROK_WEBHOOK_URL and SECRET are set", async () => {
  let webhookCall = null;
  const mockFetch = async (url, init) => {
    if (String(url).includes("/rest/v1/ai_decision_cards")) {
      return new Response(
        JSON.stringify([{ id: CARD_ID, title: "PR #1351 昭梧排盤結果區折疊收合優化", status: "skipped" }]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    webhookCall = { url: String(url), headers: init.headers, body: init.body };
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const env = { ...BASE_ENV, GROK_WEBHOOK_URL: WEBHOOK_URL, GROK_WEBHOOK_SECRET: WEBHOOK_SECRET };
  const req = new Request(`${ORIGIN}/api/owner/console/decide`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", "x-owner-key": OWNER_KEY, "content-type": "application/json" },
    body: JSON.stringify({ card_id: CARD_ID, action: "skip", note: "先暫緩" }),
  });
  const res = await handleConsoleDecide(req, undefined, { env, fetchImpl: mockFetch, now: Date.UTC(2026, 11, 19, 2, 30, 0) });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.webhook_sent, true);
  assert.equal(webhookCall.url, WEBHOOK_URL);
  const parsedWebhook = JSON.parse(webhookCall.body);
  assert.equal(parsedWebhook.source, "zhaowu-console");
  assert.equal(parsedWebhook.action, "skip");
  assert.equal(parsedWebhook.card_id, CARD_ID);
  assert.equal(parsedWebhook.note, "先暫緩");
  const expectedSig = `sha256=${createHmac("sha256", WEBHOOK_SECRET).update(webhookCall.body, "utf8").digest("hex")}`;
  assert.equal(webhookCall.headers["X-Zhaowu-Signature"], expectedSig);
});

test("POST /api/owner/console/assign validates length, handles missing webhook, and forwards signed payload", async () => {
  const tooLongReq = new Request(`${ORIGIN}/api/owner/console/assign`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", cookie: ownerCookieHeader(), "content-type": "application/json" },
    body: JSON.stringify({ text: "x".repeat(501) }),
  });
  assert.equal((await handleConsoleAssign(tooLongReq, undefined, { env: BASE_ENV })).status, 400);

  const missingWebhookReq = new Request(`${ORIGIN}/api/owner/console/assign`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", cookie: ownerCookieHeader(), "content-type": "application/json" },
    body: JSON.stringify({ text: "請先檢查 PR #1351" }),
  });
  const missingBody = await (await handleConsoleAssign(missingWebhookReq, undefined, { env: BASE_ENV })).json();
  assert.deepEqual(missingBody, {
    ok: false,
    webhook_sent: false,
    reason: "webhook_env_not_configured",
  });

  let forwarded = null;
  const mockFetch = async (url, init) => {
    forwarded = { url: String(url), headers: init.headers, body: init.body };
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  const env = { ...BASE_ENV, GROK_WEBHOOK_URL: WEBHOOK_URL, GROK_WEBHOOK_SECRET: WEBHOOK_SECRET };
  const okReq = new Request(`${ORIGIN}/api/owner/console/assign`, {
    method: "POST",
    headers: { origin: ORIGIN, host: "zhao-wu.com", cookie: ownerCookieHeader(), "content-type": "application/json" },
    body: JSON.stringify({ text: "請白澤仙君彙整今日進度" }),
  });
  const okRes = await handleConsoleAssign(okReq, undefined, { env, fetchImpl: mockFetch, now: Date.UTC(2026, 11, 19, 3, 0, 0) });
  assert.equal(okRes.status, 200);
  assert.deepEqual(await okRes.json(), { ok: true, webhook_sent: true });
  assert.equal(JSON.parse(forwarded.body).action, "assign");
  assert.equal(JSON.parse(forwarded.body).text, "請白澤仙君彙整今日進度");
  const expectedSig = `sha256=${createHmac("sha256", WEBHOOK_SECRET).update(forwarded.body, "utf8").digest("hex")}`;
  assert.equal(forwarded.headers["X-Zhaowu-Signature"], expectedSig);
});

test("ops-console static page, Pages Functions, and migration follow privacy and security contracts", () => {
  const html = readFileSync(new URL("../public/ops-console/index.html", import.meta.url), "utf8");
  const appJs = readFileSync(new URL("../public/ops-console/app.js", import.meta.url), "utf8");
  const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  const migration = readFileSync(new URL("../supabase/migrations/20261219033500_ai_ops_console.sql", import.meta.url), "utf8");

  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes">/);
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="昭梧總控">/);
  assert.match(html, /<meta name="theme-color" content="#F7F3EA">/);
  assert.doesNotMatch(sitemap, /ops-console/);
  assert.doesNotMatch(appJs, /localStorage|sessionStorage|SUPABASE_SERVICE_ROLE_KEY/);

  for (const fnFile of ["index.js", "auth.js", "decide.js", "assign.js"]) {
    assert.ok(existsSync(new URL(`../functions/api/owner/console/${fnFile}`, import.meta.url)), `Missing function ${fnFile}`);
    assert.ok(existsSync(new URL(`../api/owner/console/${fnFile}`, import.meta.url)), `Missing api ${fnFile}`);
  }

  assert.match(migration, /ENABLE ROW LEVEL SECURITY/i);
  assert.match(migration, /REVOKE ALL ON TABLE public\.ai_team_status FROM PUBLIC, anon, authenticated/i);
  assert.match(migration, /REVOKE ALL ON TABLE public\.ai_decision_cards FROM PUBLIC, anon, authenticated/i);
  assert.match(migration, /ON CONFLICT \(id\) DO NOTHING/i);
  for (const id of ["baize", "antigravity", "muse", "qingluan", "workbuddy", "chatgpt"]) {
    assert.match(migration, new RegExp(`'${id}'`));
  }
  assert.match(migration, /PR #1351 昭梧排盤結果區折疊收合優化/);
});

test("x-owner-key header guesses share the per-IP failure limit and return 429 with Retry-After", async () => {
  const ip = "203.0.113.77";
  const guess = (key, now, path = "/api/owner/console", method = "GET") => handleConsoleGet(
    new Request(`${ORIGIN}${path}`, { method, headers: { "x-owner-key": key, "cf-connecting-ip": ip } }),
    undefined,
    { env: BASE_ENV, now, fetchImpl: async () => new Response("[]", { status: 200, headers: { "content-type": "application/json" } }) },
  );
  for (let i = 0; i < 8; i++) {
    const res = await guess(`wrong-guess-${i}`, 2_000_000 + i);
    assert.equal(res.status, 401);
  }
  const blocked = await guess("wrong-guess-9", 2_000_100);
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).error, "RATE_LIMITED");
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);

  // Even the correct header key stays locked out during the window.
  const correctWhileLocked = await guess(OWNER_KEY, 2_000_200);
  assert.equal(correctWhileLocked.status, 429);

  // Login endpoint shares the same counter for this IP.
  const loginLocked = await handleConsoleAuth(
    new Request(`${ORIGIN}/api/owner/console/auth`, {
      method: "POST",
      headers: { origin: ORIGIN, host: "zhao-wu.com", "cf-connecting-ip": ip, "content-type": "application/json" },
      body: JSON.stringify({ key: OWNER_KEY }),
    }),
    undefined,
    { env: BASE_ENV, now: 2_000_300 },
  );
  assert.equal(loginLocked.status, 429);

  // A different IP is unaffected.
  const otherIp = await handleConsoleGet(
    new Request(`${ORIGIN}/api/owner/console`, { headers: { "x-owner-key": OWNER_KEY, "cf-connecting-ip": "203.0.113.78" } }),
    undefined,
    { env: BASE_ENV, now: 2_000_400, fetchImpl: async () => new Response("[]", { status: 200, headers: { "content-type": "application/json" } }) },
  );
  assert.equal(otherIp.status, 200);

  // After the 15-minute window the correct key works again.
  const afterWindow = await guess(OWNER_KEY, 2_000_000 + 15 * 60_000 + 1);
  assert.equal(afterWindow.status, 200);

  // POST decide/assign header path is limited too.
  for (let i = 0; i < 8; i++) {
    const res = await handleConsoleAssign(
      new Request(`${ORIGIN}/api/owner/console/assign`, { method: "POST", headers: { origin: ORIGIN, host: "zhao-wu.com", "x-owner-key": `bad-${i}`, "cf-connecting-ip": ip, "content-type": "application/json" }, body: JSON.stringify({ text: "x" }) }),
      undefined,
      { env: BASE_ENV, now: 5_000_000 + i },
    );
    assert.equal(res.status, 401);
  }
  const assignLocked = await handleConsoleDecide(
    new Request(`${ORIGIN}/api/owner/console/decide`, { method: "POST", headers: { origin: ORIGIN, host: "zhao-wu.com", "x-owner-key": OWNER_KEY, "cf-connecting-ip": ip, "content-type": "application/json" }, body: JSON.stringify({ card_id: CARD_ID, action: "approve" }) }),
    undefined,
    { env: BASE_ENV, now: 5_000_100 },
  );
  assert.equal(assignLocked.status, 429);
});
