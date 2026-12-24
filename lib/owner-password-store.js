import { pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { isValidOwnerSecret } from "./owner-session-cookie.js";

// Owner password changed in-site (2026-12-24): the salted PBKDF2 record lives in
// Cloudflare KV (binding ZHAOWU_OWNER_KV, key below). Pages Functions wrappers
// call setOwnerKv(env.ZHAOWU_OWNER_KV) per request; the binding is identical for
// every request in an isolate, so a module-level slot is safe. Without a binding
// (Vercel/local/tests) verification falls back to the env SHA-256 hash exactly
// as before. Plaintext passwords are never stored or logged.
const KV_KEY = "owner-password-v1";
// Cloudflare Workers caps PBKDF2 at 100,000 iterations and throws above it in
// production (local Node/workerd does not enforce the cap, so 210k passed every
// local test and 503d on every real password change). Never raise this.
const ITERATIONS = 100_000;
const KEYLEN = 32;

let boundKv = null;

export function setOwnerKv(kv) {
  boundKv = kv && typeof kv.get === "function" && typeof kv.put === "function" ? kv : null;
}

export function ownerKvBound() {
  return boundKv !== null;
}

function derive(password, salt, iterations) {
  return new Promise((resolve, reject) => {
    pbkdf2(String(password), salt, iterations, KEYLEN, "sha256", (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashOwnerPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, ITERATIONS);
  return {
    v: 1,
    algo: "pbkdf2-sha256",
    iterations: ITERATIONS,
    salt: salt.toString("hex"),
    hash: hash.toString("hex"),
    updatedAt: new Date().toISOString(),
  };
}

function validRecord(record) {
  return Boolean(
    record && typeof record === "object" && record.v === 1
    && /^[a-f0-9]{32}$/i.test(String(record.salt ?? ""))
    && /^[a-f0-9]{64}$/i.test(String(record.hash ?? ""))
    && Number.isSafeInteger(record.iterations)
    && record.iterations >= 100_000 && record.iterations <= 100_000,
  );
}

/** Returns the stored record, or null when KV is unbound / no password was ever set in-site. Throws on KV read failure. */
export async function readStoredPasswordRecord() {
  if (!boundKv) return null;
  const raw = await boundKv.get(KV_KEY);
  if (!raw) return null;
  let record = null;
  try { record = JSON.parse(raw); } catch { return null; }
  return validRecord(record) ? record : null;
}

export async function writeStoredPasswordRecord(record) {
  if (!boundKv) {
    const error = new Error("OWNER_PASSWORD_STORE_UNAVAILABLE");
    error.code = "OWNER_PASSWORD_STORE_UNAVAILABLE";
    throw error;
  }
  await boundKv.put(KV_KEY, JSON.stringify(record));
}

export async function verifyStoredPassword(password, record) {
  if (!validRecord(record)) return false;
  const actual = await derive(password, Buffer.from(record.salt, "hex"), record.iterations);
  const expected = Buffer.from(record.hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Stored record wins: once Shi sets a password in-site, the old env password no
 * longer works. No record (or no KV binding) falls back to the env SHA-256.
 * A bound KV that fails to read fails closed instead of reviving the old password.
 */
export async function verifyOwnerPassword(password, env = process.env) {
  if (!password || String(password).length < 8 || String(password).length > 256) {
    return { ok: false, source: "invalid" };
  }
  let record = null;
  try {
    record = await readStoredPasswordRecord();
  } catch {
    return { ok: false, source: "unavailable" };
  }
  if (record) return { ok: await verifyStoredPassword(password, record), source: "stored" };
  return { ok: isValidOwnerSecret(password, env), source: "env" };
}
