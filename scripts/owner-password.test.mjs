import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  hashOwnerPassword,
  setOwnerKv,
  verifyOwnerPassword,
  verifyStoredPassword,
  writeStoredPasswordRecord,
} from "../lib/owner-password-store.js";
import handler from "../api/owner-password.js";

const envHash = (value) => createHash("sha256").update(value, "utf8").digest("hex");
const env = { ZHAOWU_OWNER_KEY_SHA256: envHash("old-env-password") };

function fakeKv() {
  const map = new Map();
  return {
    map,
    async get(key) { return map.get(key) ?? null; },
    async put(key, value) { map.set(key, value); },
  };
}

test("hash is salted PBKDF2 and verifies only the right password", async () => {
  const record = await hashOwnerPassword("new-password-123");
  assert.equal(record.v, 1);
  assert.match(record.salt, /^[a-f0-9]{32}$/);
  assert.match(record.hash, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(record).includes("new-password-123"));
  assert.equal(await verifyStoredPassword("new-password-123", record), true);
  assert.equal(await verifyStoredPassword("wrong-password", record), false);
});

test("no KV binding falls back to env hash", async () => {
  setOwnerKv(null);
  assert.deepEqual(await verifyOwnerPassword("old-env-password", env), { ok: true, source: "env" });
  assert.equal((await verifyOwnerPassword("nope-nope-nope", env)).ok, false);
});

test("stored record wins over env: old password dies, new works", async () => {
  const kv = fakeKv();
  setOwnerKv(kv);
  assert.equal((await verifyOwnerPassword("old-env-password", env)).source, "env");
  await writeStoredPasswordRecord(await hashOwnerPassword("brand-new-password"));
  assert.deepEqual(await verifyOwnerPassword("brand-new-password", env), { ok: true, source: "stored" });
  assert.deepEqual(await verifyOwnerPassword("old-env-password", env), { ok: false, source: "stored" });
  setOwnerKv(null);
});

test("bound KV read failure fails closed", async () => {
  setOwnerKv({ async get() { throw new Error("kv down"); }, async put() {} });
  assert.deepEqual(await verifyOwnerPassword("old-env-password", env), { ok: false, source: "unavailable" });
  setOwnerKv(null);
});

test("change endpoint blocks unauthenticated and non-POST", async () => {
  setOwnerKv(fakeKv());
  const get = await handler(new Request("https://zhao-wu.com/api/owner-password", { method: "GET" }));
  assert.equal(get.status, 405);
  const post = await handler(new Request("https://zhao-wu.com/api/owner-password", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://zhao-wu.com", Host: "zhao-wu.com" },
    body: JSON.stringify({ newPassword: "brand-new-password" }),
  }));
  assert.equal(post.status, 401);
  assert.equal((await post.json()).error, "OWNER_REQUIRED");
  setOwnerKv(null);
});
