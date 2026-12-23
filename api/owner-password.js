import { authenticateOwner } from "../lib/owner-auth.js";
import { hashOwnerPassword, writeStoredPasswordRecord } from "../lib/owner-password-store.js";
import { ownerSetCookie } from "../lib/owner-session-cookie.js";

// In-site owner password change. Requires an existing owner session (Face ID
// device session or password session); unauthenticated requests cannot set a
// password. The new password is salted+hashed server-side and stored in KV;
// plaintext is never stored or logged. On success the current session cookie
// is re-issued for the new password; other devices' old-password sessions stop
// validating (authenticateOwner checks the stored record), Face ID device
// sessions are unaffected.

function headerValue(req, name) {
  const headers = req?.headers;
  if (!headers) return "";
  if (typeof headers.get === "function") return String(headers.get(name) ?? "");
  const raw = headers[name] ?? headers[name.toLowerCase()];
  return String(Array.isArray(raw) ? raw[0] : raw ?? "");
}

function requestIsSameOrigin(req) {
  const origin = headerValue(req, "origin").trim();
  if (!origin) return false;
  const forwardedHost = (headerValue(req, "x-forwarded-host") || headerValue(req, "host")).split(",")[0].trim();
  if (!forwardedHost) return false;
  try { return new URL(origin).host === forwardedHost; } catch { return false; }
}

function json(res, status, body, extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  };
  if (res && typeof res.status === "function" && typeof res.setHeader === "function") {
    for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
    return res.status(status).json(body);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function readJsonBody(req) {
  if (typeof req?.json === "function") {
    try { return await req.json(); } catch { return {}; }
  }
  if (
    req?.body
    && typeof req.body === "object"
    && !Buffer.isBuffer(req.body)
    && Object.getPrototypeOf(req.body) === Object.prototype
  ) return req.body;
  if (typeof req?.body === "string") {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

export default async function handler(req, res) {
  try {
    if ((req.method || "GET") !== "POST") return json(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
    if (!requestIsSameOrigin(req)) return json(res, 403, { ok: false, error: "ORIGIN_REJECTED" });
    const owner = await authenticateOwner(req);
    if (!owner) return json(res, 401, { ok: false, error: "OWNER_REQUIRED" });
    const body = await readJsonBody(req);
    const newPassword = String(body?.newPassword ?? "");
    if (newPassword.length < 8 || newPassword.length > 256) {
      return json(res, 400, { ok: false, error: "INVALID_PASSWORD_LENGTH" });
    }
    const record = await hashOwnerPassword(newPassword);
    await writeStoredPasswordRecord(record);
    return json(res, 200, { ok: true }, { "Set-Cookie": ownerSetCookie(newPassword) });
  } catch (error) {
    if (error?.code === "OWNER_PASSWORD_STORE_UNAVAILABLE") {
      return json(res, 503, { ok: false, error: "OWNER_PASSWORD_STORE_UNAVAILABLE" });
    }
    return json(res, 503, { ok: false, error: "OWNER_PASSWORD_UNAVAILABLE" });
  }
}
