import { createHmac } from "node:crypto";
import { authenticateOwner } from "./owner-auth.js";
import { isValidOwnerSecret, ownerSetCookie } from "./owner-session-cookie.js";
import { ownerSupabaseUrl } from "./owner-supabase-origin.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEAM_ORDER = ["baize", "antigravity", "muse", "qingluan", "workbuddy", "chatgpt"];
const AUTH_WINDOW_MS = 15 * 60_000;
const AUTH_MAX_FAILURES = 8;
const AUTH_MAX_ENTRIES = 4096;
const UPSTREAM_TIMEOUT_MS = 10_000;

const authFailures = new Map();

export function resetConsoleAuthFailuresForTest() {
  authFailures.clear();
}

function headerValue(req, name) {
  const headers = req?.headers;
  if (!headers) return "";
  if (typeof headers.get === "function") return String(headers.get(name) ?? "");
  const raw = headers[name] ?? headers[name.toLowerCase()];
  return String(Array.isArray(raw) ? raw[0] : raw ?? "");
}

function normalizeOrigin(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.origin;
  } catch {
    return "";
  }
}

function allowedOrigins(env = process.env) {
  const origins = new Set();
  for (const raw of String(env?.ZHAOWU_OWNER_ALLOWED_ORIGINS ?? "").split(",")) {
    const origin = normalizeOrigin(raw);
    if (origin) origins.add(origin);
  }
  for (const key of [
    "URL",
    "DEPLOY_PRIME_URL",
    "DEPLOY_URL",
    "VERCEL_URL",
    "VERCEL_BRANCH_URL",
    "VERCEL_PROJECT_PRODUCTION_URL",
    "CF_PAGES_URL",
  ]) {
    const origin = normalizeOrigin(env?.[key]);
    if (origin) origins.add(origin);
  }
  return origins;
}

export function requestIsSameOrigin(req, env = process.env) {
  const fetchSite = headerValue(req, "sec-fetch-site").trim().toLowerCase();
  if (fetchSite && fetchSite !== "same-origin") return false;

  const rawOrigin = headerValue(req, "origin").trim();
  if (!rawOrigin) return true;

  const origin = normalizeOrigin(rawOrigin);
  if (!origin) return false;
  const forwardedHost = headerValue(req, "x-forwarded-host").split(",")[0].trim();
  const requestHost = forwardedHost || headerValue(req, "host").trim();
  let matchesHost = false;
  try {
    matchesHost = Boolean(requestHost) && new URL(origin).host === requestHost;
  } catch {
    matchesHost = false;
  }
  return matchesHost || allowedOrigins(env).has(origin);
}

function jsonResponse(res, status, body, extraHeaders = {}) {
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
    try {
      return await req.json();
    } catch {
      return {};
    }
  }
  if (
    req?.body
    && typeof req.body === "object"
    && !Buffer.isBuffer(req.body)
    && Object.getPrototypeOf(req.body) === Object.prototype
  ) {
    return req.body;
  }
  if (typeof req?.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

function supabaseServiceKeyFromEnv(env = process.env) {
  const direct = String(env?.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (direct) return direct;
  try {
    const parsed = JSON.parse(String(env?.SUPABASE_SECRET_KEYS ?? "{}"));
    return typeof parsed?.default === "string" ? parsed.default.trim() : "";
  } catch {
    return "";
  }
}

// Result kinds: "header" / session owner, null (unauthenticated), or a 429 Response when
// this client IP is locked out after too many failed owner-key attempts (shared with /auth).
async function authorizeConsoleOwner(req, res, { env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  const headerKey = headerValue(req, "x-owner-key").trim();
  if (headerKey) {
    const address = clientAddress(req, env);
    const limited = ownerKeyLockout(res, address, now);
    if (limited) return limited;
    if (isValidOwnerSecret(headerKey, env)) {
      authFailures.delete(address);
      return { kind: "header" };
    }
    recordOwnerKeyFailure(address, now);
    return null;
  }
  const owner = await authenticateOwner(req, { env, fetchImpl, now });
  return owner ?? null;
}

const RATE_LIMITED = Symbol("rate_limited");

function isRateLimitedResult(owner) {
  return Boolean(owner && typeof owner === "object" && owner.kind === RATE_LIMITED);
}

function ownerKeyLockout(res, address, now) {
  pruneFailures(now);
  const existing = authFailures.get(address);
  if (existing?.count >= AUTH_MAX_FAILURES || (!existing && authFailures.size >= AUTH_MAX_ENTRIES)) {
    const until = existing?.until ?? authFailures.values().next().value.until;
    return {
      kind: RATE_LIMITED,
      response: jsonResponse(
        res,
        429,
        { ok: false, error: "RATE_LIMITED" },
        { "Retry-After": String(Math.max(1, Math.ceil((until - now) / 1000))) },
      ),
    };
  }
  return null;
}

function recordOwnerKeyFailure(address, now) {
  const existing = authFailures.get(address);
  authFailures.set(address, {
    count: (existing?.count ?? 0) + 1,
    until: existing?.until ?? now + AUTH_WINDOW_MS,
  });
}

function isMissingTableError(status, payload, rawText) {
  const code = String(payload?.code ?? "");
  const message = `${payload?.message ?? ""} ${payload?.hint ?? ""} ${rawText ?? ""}`;
  if (code === "PGRST205" || code === "42P01") return true;
  if (status === 404 && /schema cache|does not exist|Could not find the table/i.test(message)) return true;
  return /relation .* does not exist|Could not find the table/i.test(message);
}

async function supabaseRest(path, { method = "GET", body, env = process.env, fetchImpl = fetch } = {}) {
  const serviceKey = supabaseServiceKeyFromEnv(env);
  if (!serviceKey) {
    return { ok: false, status: 503, error: "supabase_not_configured", message: "Supabase service key not configured" };
  }
  const baseUrl = ownerSupabaseUrl(env);
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers.Prefer = "return=representation";
  }

  let response;
  try {
    response = await fetchImpl(`${baseUrl}/rest/v1/${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, status: 502, error: "supabase_unavailable", message: "無法連線至資料庫" };
  }

  const rawText = await response.text();
  let parsed = null;
  try {
    parsed = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    if (isMissingTableError(response.status, parsed, rawText)) {
      return { ok: false, status: 503, error: "tables_missing", message: "資料表尚未建立" };
    }
    return {
      ok: false,
      status: 502,
      error: "supabase_unavailable",
      message: String(parsed?.message || `資料庫錯誤 (${response.status})`),
    };
  }

  return { ok: true, data: parsed };
}

function sortTeamRows(rows) {
  const list = Array.isArray(rows) ? [...rows] : [];
  return list.sort((a, b) => {
    const idxA = TEAM_ORDER.indexOf(String(a?.id ?? ""));
    const idxB = TEAM_ORDER.indexOf(String(b?.id ?? ""));
    if (idxA >= 0 && idxB >= 0) return idxA - idxB;
    if (idxA >= 0) return -1;
    if (idxB >= 0) return 1;
    return String(a?.id ?? "").localeCompare(String(b?.id ?? ""));
  });
}

function sortDecisionCards(rows) {
  const list = Array.isArray(rows) ? [...rows] : [];
  return list.sort((a, b) => {
    const aPending = a?.status === "pending" ? 0 : 1;
    const bPending = b?.status === "pending" ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    const aTime = Date.parse(a?.created_at || "") || 0;
    const bTime = Date.parse(b?.created_at || "") || 0;
    return bTime - aTime;
  });
}

export function signWebhookBody(rawBody, secret) {
  const trimmed = String(secret ?? "").trim();
  if (!trimmed) return "";
  return `sha256=${createHmac("sha256", trimmed).update(rawBody, "utf8").digest("hex")}`;
}

async function forwardGrokWebhook(payload, { env = process.env, fetchImpl = fetch } = {}) {
  const webhookUrl = String(env?.GROK_WEBHOOK_URL ?? "").trim();
  if (!webhookUrl) {
    return { sent: false, reason: "webhook_env_not_configured" };
  }

  const rawBody = JSON.stringify(payload);
  const headers = { "Content-Type": "application/json" };
  const signature = signWebhookBody(rawBody, env?.GROK_WEBHOOK_SECRET);
  if (signature) {
    headers["X-Zhaowu-Signature"] = signature;
  }

  try {
    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      headers,
      body: rawBody,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) {
      return { sent: false, reason: "webhook_delivery_failed", status: res.status };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: "webhook_delivery_failed", status: 0 };
  }
}

function clientAddress(req, env = process.env) {
  return (
    headerValue(req, "cf-connecting-ip").trim()
    || headerValue(req, "x-forwarded-for").split(",")[0].trim()
    || (env?.VERCEL === "1" ? headerValue(req, "x-vercel-forwarded-for").trim() : "")
    || req?.socket?.remoteAddress
    || "local"
  );
}

function pruneFailures(now) {
  for (const [key, entry] of authFailures) {
    if (entry.until > now) break;
    authFailures.delete(key);
  }
}

export async function handleConsoleGet(req, res, deps = {}) {
  const { env = process.env, fetchImpl = fetch, now = Date.now() } = deps;
  if ((req?.method || "GET") !== "GET") {
    return jsonResponse(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
  }
  const owner = await authorizeConsoleOwner(req, res, { env, fetchImpl, now });
  if (isRateLimitedResult(owner)) return owner.response;
  if (!owner) {
    return jsonResponse(res, 401, { ok: false, error: "OWNER_REQUIRED" });
  }

  const [teamRes, cardsRes] = await Promise.all([
    supabaseRest(
      "ai_team_status?select=id,display_name,role,status,current_task,progress_note,quota_note,updated_at&order=id.asc",
      { env, fetchImpl },
    ),
    supabaseRest(
      "ai_decision_cards?select=id,title,summary,category,ref_url,status,created_at,decided_at,decided_by,result_note&order=created_at.desc",
      { env, fetchImpl },
    ),
  ]);

  if (!teamRes.ok) {
    return jsonResponse(res, teamRes.status, { ok: false, error: teamRes.error, message: teamRes.message });
  }
  if (!cardsRes.ok) {
    return jsonResponse(res, cardsRes.status, { ok: false, error: cardsRes.error, message: cardsRes.message });
  }

  return jsonResponse(res, 200, {
    ok: true,
    team: sortTeamRows(teamRes.data),
    cards: sortDecisionCards(cardsRes.data),
    updatedAt: new Date(now).toISOString(),
  });
}

export async function handleConsoleAuth(req, res, deps = {}) {
  const { env = process.env, now = Date.now() } = deps;
  if ((req?.method || "GET") !== "POST") {
    return jsonResponse(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
  }
  if (!requestIsSameOrigin(req, env)) {
    return jsonResponse(res, 403, { ok: false, error: "ORIGIN_REJECTED" });
  }

  const address = clientAddress(req, env);
  pruneFailures(now);
  const existing = authFailures.get(address);
  if (existing?.count >= AUTH_MAX_FAILURES || (!existing && authFailures.size >= AUTH_MAX_ENTRIES)) {
    const until = existing?.until ?? authFailures.values().next().value.until;
    return jsonResponse(
      res,
      429,
      { ok: false, error: "RATE_LIMITED" },
      { "Retry-After": String(Math.max(1, Math.ceil((until - now) / 1000))) },
    );
  }

  const body = await readJsonBody(req);
  const key = String(body?.key ?? "");
  if (!isValidOwnerSecret(key, env)) {
    authFailures.set(address, {
      count: (existing?.count ?? 0) + 1,
      until: existing?.until ?? now + AUTH_WINDOW_MS,
    });
    return jsonResponse(res, 401, { ok: false, error: "INVALID_OWNER_KEY" });
  }

  authFailures.delete(address);
  try {
    const cookie = ownerSetCookie(key, { env, now });
    return jsonResponse(res, 200, { ok: true }, { "Set-Cookie": cookie });
  } catch {
    return jsonResponse(res, 503, { ok: false, error: "OWNER_LOGIN_UNAVAILABLE" });
  }
}

export async function handleConsoleDecide(req, res, deps = {}) {
  const { env = process.env, fetchImpl = fetch, now = Date.now() } = deps;
  if ((req?.method || "GET") !== "POST") {
    return jsonResponse(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
  }
  if (!requestIsSameOrigin(req, env)) {
    return jsonResponse(res, 403, { ok: false, error: "ORIGIN_REJECTED" });
  }
  const owner = await authorizeConsoleOwner(req, res, { env, fetchImpl, now });
  if (isRateLimitedResult(owner)) return owner.response;
  if (!owner) {
    return jsonResponse(res, 401, { ok: false, error: "OWNER_REQUIRED" });
  }

  const body = await readJsonBody(req);
  const cardId = String(body?.card_id ?? "").trim();
  const action = String(body?.action ?? "").trim();
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";

  if (!UUID_RE.test(cardId)) {
    return jsonResponse(res, 400, { ok: false, error: "INVALID_CARD_ID" });
  }
  if (action !== "approve" && action !== "skip") {
    return jsonResponse(res, 400, { ok: false, error: "INVALID_ACTION" });
  }

  const nowIso = new Date(now).toISOString();
  const nextStatus = action === "approve" ? "approved" : "skipped";
  const patchRes = await supabaseRest(
    `ai_decision_cards?id=eq.${encodeURIComponent(cardId)}&select=id,title,summary,category,ref_url,status,created_at,decided_at,decided_by,result_note`,
    {
      method: "PATCH",
      body: {
        status: nextStatus,
        decided_at: nowIso,
        decided_by: "stone",
        result_note: note || null,
      },
      env,
      fetchImpl,
    },
  );

  if (!patchRes.ok) {
    return jsonResponse(res, patchRes.status, { ok: false, error: patchRes.error, message: patchRes.message });
  }
  const rows = Array.isArray(patchRes.data) ? patchRes.data : [];
  if (rows.length === 0) {
    return jsonResponse(res, 404, { ok: false, error: "CARD_NOT_FOUND" });
  }

  const card = rows[0];
  const webhook = await forwardGrokWebhook(
    {
      source: "zhaowu-console",
      action,
      card_id: card.id,
      title: String(card.title ?? ""),
      note,
      timestamp: nowIso,
    },
    { env, fetchImpl },
  );

  if (!webhook.sent) {
    return jsonResponse(res, 200, {
      ok: true,
      card,
      webhook_sent: false,
      reason: webhook.reason,
      ...(webhook.status !== undefined ? { webhook_status: webhook.status } : {}),
    });
  }

  return jsonResponse(res, 200, {
    ok: true,
    card,
    webhook_sent: true,
  });
}

export async function handleConsoleAssign(req, res, deps = {}) {
  const { env = process.env, fetchImpl = fetch, now = Date.now() } = deps;
  if ((req?.method || "GET") !== "POST") {
    return jsonResponse(res, 405, { ok: false, error: "METHOD_NOT_ALLOWED" });
  }
  if (!requestIsSameOrigin(req, env)) {
    return jsonResponse(res, 403, { ok: false, error: "ORIGIN_REJECTED" });
  }
  const owner = await authorizeConsoleOwner(req, res, { env, fetchImpl, now });
  if (isRateLimitedResult(owner)) return owner.response;
  if (!owner) {
    return jsonResponse(res, 401, { ok: false, error: "OWNER_REQUIRED" });
  }

  const body = await readJsonBody(req);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) {
    return jsonResponse(res, 400, { ok: false, error: "EMPTY_ASSIGNMENT" });
  }
  if (text.length > 500) {
    return jsonResponse(res, 400, { ok: false, error: "ASSIGNMENT_TOO_LONG" });
  }

  const nowIso = new Date(now).toISOString();
  const webhook = await forwardGrokWebhook(
    {
      source: "zhaowu-console",
      action: "assign",
      text,
      timestamp: nowIso,
    },
    { env, fetchImpl },
  );

  if (!webhook.sent) {
    const status = webhook.reason === "webhook_env_not_configured" ? 200 : 502;
    return jsonResponse(res, status, {
      ok: false,
      webhook_sent: false,
      reason: webhook.reason,
      ...(webhook.status !== undefined ? { webhook_status: webhook.status } : {}),
    });
  }

  return jsonResponse(res, 200, {
    ok: true,
    webhook_sent: true,
  });
}
