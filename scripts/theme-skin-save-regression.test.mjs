import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ownerData, { publishSiteSkinFallback } from "../api/owner-data.js";
import { OWNER_COOKIE, ownerCookieValue } from "../lib/owner-session-cookie.js";
import { ownerSupabaseUrl, OWNER_PRODUCTION_SUPABASE_URL } from "../lib/owner-supabase-origin.js";

const OWNER = "test-owner-secret-regression";
const ORIGIN = "https://zhao-wu.com";
const ENV = {
  ZHAOWU_OWNER_BRIDGE_SECRET: "c".repeat(32),
  ZHAOWU_OWNER_KEY_SHA256: createHash("sha256").update(OWNER, "utf8").digest("hex"),
  ZHAOWU_OWNER_ALLOWED_ORIGINS: ORIGIN,
};

function makeReq(payload) {
  const cookie = `${OWNER_COOKIE}=${encodeURIComponent(ownerCookieValue(OWNER, { env: ENV }))}`;
  return {
    method: "POST",
    url: `${ORIGIN}/api/owner-data`,
    headers: new Headers({
      origin: ORIGIN,
      host: "zhao-wu.com",
      "sec-fetch-site": "same-origin",
      cookie,
      "content-type": "application/json",
    }),
    async json() { return payload; },
  };
}

async function withEnv(extraEnv, fetchImpl, fn) {
  const saved = new Map();
  const merged = { ...ENV, ...extraEnv };
  for (const key of new Set([...Object.keys(merged), "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS"])) {
    saved.set(key, process.env[key]);
    if (key in merged) process.env[key] = merged[key];
    else delete process.env[key];
  }
  const realFetch = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = realFetch;
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("Cloudflare Pages without SUPABASE_SERVICE_ROLE_KEY publishes skin + allowedSkins via Edge bridge", async () => {
  for (const allowedSkins of [["pastel-koi", "moon-lotus-boat"], []]) {
    const calls = [];
    const response = await withEnv({}, async (url, init) => {
      calls.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ ok: true, skin: "moon-lotus-boat", updatedAt: "2026-12-12T00:00:00.000Z", allowedSkins }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }, () => ownerData(makeReq({ action: "site-skin.publish", skin: "moon-lotus-boat", allowedSkins })));

    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.skin, "moon-lotus-boat");
    assert.deepEqual(body.allowedSkins, allowedSkins);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /\/functions\/v1\/zhaowu-owner-data$/);
    assert.deepEqual(calls[0].body.allowedSkins, allowedSkins);
  }
});

test("upstream 503 falls back to direct REST upsert when SUPABASE_SECRET_KEYS is configured", async () => {
  const calls = [];
  const secretKeys = JSON.stringify({ default: "test-secret-key-from-json" });
  const response = await withEnv({ SUPABASE_SECRET_KEYS: secretKeys }, async (url, init) => {
    calls.push(String(url));
    if (String(url).includes("/functions/v1/zhaowu-owner-data")) {
      return new Response(JSON.stringify({ ok: false, error: "SUPABASE_ENV_MISSING" }), { status: 503 });
    }
    const body = JSON.parse(init.body);
    return new Response(JSON.stringify([{ value: body.value, updated_at: body.updated_at }]), { status: 201 });
  }, () => ownerData(makeReq({ action: "site-skin.publish", skin: "song-clear-dragon" })));

  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.ok, true);
  assert.equal(data.skin, "song-clear-dragon");
  assert.ok(calls.some((u) => u.includes("/rest/v1/site_settings")));
});

test("publishSiteSkinFallback supports SUPABASE_SECRET_KEYS and rejects invalid allowedSkins", async () => {
  const bad = await publishSiteSkinFallback("moon-lotus-boat", { SUPABASE_SECRET_KEYS: '{"default":"k"}' }, fetch, ["bad skin!"]);
  assert.equal(bad.status, 400);
  const ok = await publishSiteSkinFallback(
    "moon-lotus-boat",
    { SUPABASE_URL: "https://example.supabase.co", SUPABASE_SECRET_KEYS: '{"default":"k"}' },
    async (_url, init) => new Response(JSON.stringify([JSON.parse(init.body)]), { status: 201 }),
    [],
  );
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.allowedSkins, []);
});

test("ownerSupabaseUrl ignores relative /sb proxy path and falls back to production Supabase origin", () => {
  assert.equal(ownerSupabaseUrl({ VITE_SUPABASE_URL: "/sb" }), OWNER_PRODUCTION_SUPABASE_URL);
});

test("Edge publishSiteSkin supports allowedSkins persistence and readback verification", () => {
  const edge = readFileSync(new URL("../supabase/functions/zhaowu-owner-data/index.ts", import.meta.url), "utf8");
  assert.match(edge, /parseAllowedSkins/);
  assert.match(edge, /SUPABASE_SECRET_KEYS/);
  assert.match(edge, /JSON\.stringify\(data\?\.value\?\.allowedSkins\)\s*!==\s*JSON\.stringify\(allowedSkins\)/);
});

test("client publishSkin confirms empty allowedSkins and flags 401 as OwnerAuthError", async () => {
  const attrs = new Map();
  const storage = new Map();
  let mode = "empty-allowed";
  const context = vm.createContext({
    Event,
    AbortSignal,
    FROST_SKIN_ID: "solar-frost-descent",
    WINTER_SKIN_ID: "solar-start-winter",
    SEASONAL_AUTO_ID: "solar-auto",
    seasonalPackForSkin: () => null,
    seasonalSkinId: () => "solar-frost-descent",
    frostEdition: () => ({ art: "/test.webp" }),
    useEffect: () => {},
    useState: (initial) => [initial, () => {}],
    document: {
      documentElement: {
        style: { setProperty() {}, removeProperty() {} },
        setAttribute: (k, v) => attrs.set(k, v),
        removeAttribute: (k) => attrs.delete(k),
        getAttribute: (k) => attrs.get(k) ?? null,
      },
      querySelector: () => null,
    },
    window: { dispatchEvent() {} },
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: (k) => storage.delete(k) },
    fetch: async () => {
      if (mode === "unauthorized") return { ok: false, status: 401, json: async () => ({ ok: false, error: "OWNER_REQUIRED" }) };
      return { ok: true, status: 200, json: async () => ({ ok: true, skin: "moon-lotus-boat", allowedSkins: [] }) };
    },
  });
  const source = readFileSync(new URL("../src/lib/theme-skins.ts", import.meta.url), "utf8")
    .replace(/^import .* from ['"][^'"]+['"];?\r?\n/gm, "");
  vm.runInContext(stripTypeScriptTypes(source).replace(/\bexport /g, ""), context);

  await vm.runInContext('publishSkin("moon-lotus-boat", [])', context);
  assert.equal(attrs.get("data-zws"), "moon-lotus-boat");

  mode = "unauthorized";
  await assert.rejects(
    vm.runInContext('publishSkin("moon-lotus-boat")', context),
    (err) => err.name === "OwnerAuthError" && /登入已失效/.test(err.message),
  );
});
