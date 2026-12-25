import assert from "node:assert/strict";
import test from "node:test";
import {
  OWNER_COOKIE,
  OWNER_SESSION_MAX_AGE_SECONDS,
  ownerClearCookie,
  ownerCookieValue,
  ownerSecretFromCookieValue,
  ownerSecretFromRequest,
  ownerSetCookie,
} from "../lib/owner-session-cookie.js";

const SECRET = "correct-horse-battery-staple";
const isValid = (value) => value === SECRET;
const env = { ZHAOWU_OWNER_BRIDGE_SECRET: "bridge-secret-for-tests-0123456789" };
const now = 1_800_000_000_000;

test("signed cookie uses v2 HMAC token format without raw secret and round-trips", () => {
  const value = ownerCookieValue(SECRET, { env, now });
  assert.match(value, /^v2\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.ok(!value.includes(SECRET));
  assert.equal(ownerSecretFromCookieValue(value, { env, now, isValid }), SECRET);
});

test("each login produces a different cookie value", () => {
  assert.notEqual(ownerCookieValue(SECRET, { env, now }), ownerCookieValue(SECRET, { env, now }));
});

test("sealed cookie expires after the max age", () => {
  const value = ownerCookieValue(SECRET, { env, now });
  const justBefore = now + (OWNER_SESSION_MAX_AGE_SECONDS - 5) * 1000;
  const after = now + (OWNER_SESSION_MAX_AGE_SECONDS + 5) * 1000;
  assert.equal(ownerSecretFromCookieValue(value, { env, now: justBefore, isValid }), SECRET);
  assert.equal(ownerSecretFromCookieValue(value, { env, now: after, isValid }), "");
});

test("tampered, truncated, malformed or wrong-key cookies are rejected", () => {
  const value = ownerCookieValue(SECRET, { env, now });
  const [, payloadPart, tagPart] = value.split(".");
  const flippedTag = tagPart.slice(0, -2) + (tagPart.endsWith("A") ? "BB" : "AA");
  const forgedPayload = Buffer.from(JSON.stringify({ s: SECRET, exp: Math.floor(now / 1000) + 999999 }), "utf8").toString("base64url");
  assert.equal(ownerSecretFromCookieValue(`v2.${payloadPart}.${flippedTag}`, { env, now, isValid }), "");
  assert.equal(ownerSecretFromCookieValue(`v2.${forgedPayload}.${tagPart}`, { env, now, isValid }), "");
  assert.equal(ownerSecretFromCookieValue(`${value}.extra`, { env, now, isValid }), "");
  assert.equal(ownerSecretFromCookieValue(value.slice(0, 20), { env, now, isValid }), "");
  for (const bad of ["v1.", "v2.", "v2..tag", "v2.payload.", `v3.${payloadPart}.${tagPart}`]) {
    assert.equal(ownerSecretFromCookieValue(bad, { env, now, isValid }), "");
  }
  assert.equal(ownerSecretFromCookieValue(value, { env: { ZHAOWU_OWNER_BRIDGE_SECRET: "another-bridge-secret-0123456789" }, now, isValid }), "");
});

test("a sealed cookie holding a wrong secret is rejected", () => {
  const value = ownerCookieValue("not-the-owner-secret", { env, now });
  assert.equal(ownerSecretFromCookieValue(value, { env, now, isValid }), "");
});

test("sealed cookies fail closed when the server key is missing", () => {
  const value = ownerCookieValue(SECRET, { env, now });
  assert.equal(ownerSecretFromCookieValue(value, { env: {}, now, isValid }), "");
});

test("missing or short server keys never issue a cookie", () => {
  for (const invalidEnv of [{}, { ZHAOWU_OWNER_BRIDGE_SECRET: "short" }]) {
    assert.throws(() => ownerCookieValue(SECRET, { env: invalidEnv, now }), /OWNER_SESSION_NOT_CONFIGURED/);
    assert.throws(() => ownerSetCookie(SECRET, { env: invalidEnv, now }), /OWNER_SESSION_NOT_CONFIGURED/);
  }
});

test("plaintext passwords and encoded alternatives cannot act as session cookies", () => {
  for (const value of [SECRET, encodeURIComponent(SECRET), "wrong", ""]) {
    assert.equal(ownerSecretFromCookieValue(value, { env, now, isValid }), "");
    assert.equal(ownerSecretFromCookieValue(value, { env: {}, now, isValid }), "");
  }
});

test("set/clear cookie headers keep the hardened attributes", () => {
  const set = ownerSetCookie(SECRET, { env, now });
  assert.ok(set.startsWith(`${OWNER_COOKIE}=`));
  assert.match(set, /; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000$/);
  assert.ok(!decodeURIComponent(set).includes(SECRET));
  assert.match(ownerClearCookie(), /Max-Age=0$/);
});

test("request helper reads the cookie from node-style and fetch-style headers", () => {
  const value = ownerCookieValue(SECRET, { env, now });
  const cookie = `a=b; ${OWNER_COOKIE}=${encodeURIComponent(value)}; c=d`;
  const options = { env, now, isValid };
  assert.equal(ownerSecretFromRequest({ headers: { cookie } }, options), SECRET);
  assert.equal(ownerSecretFromRequest({ headers: new Headers({ cookie }) }, options), SECRET);
  assert.equal(ownerSecretFromRequest({ headers: {} }, options), "");
});

test("no api handler keeps its own copy of the owner key hash or plain-cookie check", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const file of ["owner-login", "owner-logout", "owner-session", "owner-data", "owner-music-write", "mingshu-chart", "mingshu-compare", "mingshu-locations"]) {
    const source = await readFile(new URL(`../api/${file}.js`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /OWNER_KEY_SHA256/, `${file} still embeds the key hash`);
    assert.doesNotMatch(source, /encodeURIComponent\(secret\)/, `${file} still writes the plain secret into the cookie`);
  }
});

test("rotating the configured hash invalidates an existing password session", async () => {
  const { createHash, randomBytes } = await import("node:crypto");
  const credential = randomBytes(32).toString("hex");
  const config = { ...env, ZHAOWU_OWNER_KEY_SHA256: createHash("sha256").update(credential).digest("hex") };
  const cookie = ownerCookieValue(credential, { env: config, now });
  assert.ok(ownerSecretFromCookieValue(cookie, { env: config, now }) === credential);
  config.ZHAOWU_OWNER_KEY_SHA256 = randomBytes(32).toString("hex");
  assert.equal(ownerSecretFromCookieValue(cookie, { env: config, now }), "");
});

test("session cookie module avoids node:crypto AES-GCM ciphers unsupported by Cloudflare Pages Functions", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../lib/owner-session-cookie.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /createCipheriv|createDecipheriv/);
  assert.match(source, /createHmac\("sha256"/);
  assert.match(source, /timingSafeEqual/);
});

test("owner-login issues a v2 HMAC session cookie and fails closed on bad input or missing bridge secret", async () => {
  const { createHash } = await import("node:crypto");
  const { default: ownerLogin } = await import("../api/owner-login.js");
  const { setOwnerKv } = await import("../lib/owner-password-store.js");
  const sha = (v) => createHash("sha256").update(v, "utf8").digest("hex");
  const account = "synthetic-owner@example.invalid";
  const secret = "synthetic-owner-password-for-login-test";
  const keys = ["ZHAOWU_OWNER_ACCOUNT_SHA256", "ZHAOWU_OWNER_KEY_SHA256", "ZHAOWU_OWNER_BRIDGE_SECRET"];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  setOwnerKv(null);
  process.env.ZHAOWU_OWNER_ACCOUNT_SHA256 = sha(account);
  process.env.ZHAOWU_OWNER_KEY_SHA256 = sha(secret);
  process.env.ZHAOWU_OWNER_BRIDGE_SECRET = env.ZHAOWU_OWNER_BRIDGE_SECRET;

  const post = (body, ip = "198.51.100.1") => ownerLogin(new Request("https://zhao-wu.com/api/owner-login", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://zhao-wu.com",
      "x-forwarded-host": "zhao-wu.com",
      "cf-connecting-ip": ip,
    },
    body: JSON.stringify(body),
  }));

  try {
    const okRes = await post({ email: account, secret });
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), { ok: true });
    const setCookie = okRes.headers.get("set-cookie") ?? "";
    assert.match(setCookie, /^__Host-zhaowu_owner_session=v2\./);
    assert.equal(ownerSecretFromRequest({ headers: { cookie: setCookie.split(";")[0] } }), secret);

    const badRes = await post({ email: account, secret: "wrong-password" }, "198.51.100.2");
    assert.equal(badRes.status, 401);
    assert.deepEqual(await badRes.json(), { ok: false, error: "INVALID_OWNER_CREDENTIAL" });
    assert.equal(badRes.headers.get("set-cookie"), null);

    delete process.env.ZHAOWU_OWNER_BRIDGE_SECRET;
    const unconfiguredRes = await post({ email: account, secret }, "198.51.100.3");
    assert.equal(unconfiguredRes.status, 503);
    assert.deepEqual(await unconfiguredRes.json(), { ok: false, error: "OWNER_LOGIN_UNAVAILABLE" });
    assert.equal(unconfiguredRes.headers.get("set-cookie"), null);
  } finally {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
});
