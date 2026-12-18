const sessionPattern = /^cs_live_[A-Za-z0-9]{10,200}$/;
const keyPattern = /^[A-Za-z0-9-]{20,100}$/;
const chapterIdPattern = /^vol1\/ch\d{2}$/;
const DEFAULT_CHAPTER_ID = "vol1/ch04";

function reply(body, status, origin) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin",
  };
  if (origin) Object.assign(headers, {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  });
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

async function readCredentials(request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, raw = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024) { await reader.cancel(); return null; }
      raw += decoder.decode(value, { stream: true });
    }
    const { sessionId, accessKey, chapterId: rawChapterId } = JSON.parse(raw + decoder.decode());
    const chapterId = rawChapterId === undefined ? DEFAULT_CHAPTER_ID : rawChapterId;
    if (typeof chapterId !== "string" || !chapterIdPattern.test(chapterId)) return null;
    if (typeof sessionId === "string" && sessionPattern.test(sessionId)) return { sessionId, chapterId };
    if (typeof accessKey === "string" && keyPattern.test(accessKey)) return { accessKey, chapterId };
    return null;
  } catch { return null; }
}

export async function serveChapter(request, deps) {
  const origin = request.headers.get("origin") || "";
  if (origin && !deps.origins.has(origin)) return reply({ state: "locked" }, 403, "");
  const send = (state, status, extras = {}) => reply({ state, ...extras }, status, origin);
  if (request.method === "OPTIONS") return reply(null, 204, origin);
  if (request.method !== "POST") return send("locked", 405);
  if (!deps.clientKey || !deps.ready) return send("unavailable", 503);
  if (request.headers.get("apikey") !== deps.clientKey) return send("locked", 401);
  const credentials = await readCredentials(request);
  if (!credentials) return send("locked", 400);
  try {
    const { chapterId, ...lookupCredentials } = credentials;
    const purchase = await deps.lookup(lookupCredentials);
    if (!purchase || purchase.product_id !== "novel-vol1") {
      return await deps.chapterExists(chapterId) ? send("locked", 403) : send("unavailable", 503);
    }
    if (purchase.status === "pending") return send("pending", 202);
    if (purchase.status !== "paid") return send("locked", 403);
    const freeOrder = purchase.amount_cents === 0;
    if ((!freeOrder && purchase.amount_cents !== 990) || purchase.currency !== "aud" ||
        !/^evt_[A-Za-z0-9_]+$/.test(purchase.stripe_event_id ?? "") ||
        (!freeOrder && !/^pi_[A-Za-z0-9]{10,200}$/.test(purchase.payment_intent_id ?? ""))) return send("unavailable", 503);
    const sessionId = purchase.checkout_session_id;
    if (typeof sessionId !== "string" || !sessionPattern.test(sessionId)) return send("unavailable", 503);
    const state = await deps.checkPayment(sessionId);
    if (state !== "paid") {
      if (state === "locked") return send("locked", 403);
      if (state === "pending") return send("pending", 202);
      return send("unavailable", 503);
    }
    const loaded = await deps.readChapter(chapterId);
    if (loaded && typeof loaded === "object" && loaded.hidden) {
      return send("locked", 404);
    }
    const chapter = typeof loaded === "string" ? loaded : loaded?.body;
    const rawChapterEn = typeof loaded === "object" && loaded !== null ? loaded.bodyEn : null;
    const chapterEn = typeof rawChapterEn === "string" && rawChapterEn.trim() && rawChapterEn.length <= 131072
      ? rawChapterEn
      : undefined;
    if (typeof chapter !== "string" || !chapter.trim() || chapter.length > 131072) {
      return send("unavailable", 503);
    }
    return send("ready", 200, chapterEn ? { chapter, chapterEn } : { chapter });
  } catch {
    // Never log request credentials, provider responses or the author's text.
    return send("unavailable", 503);
  }
}

export function paymentState(checkout, expectedSession) {
  if (checkout?.id !== expectedSession || checkout.mode !== "payment") return "unavailable";
  if (checkout.payment_status === "unpaid") return "pending";
  if (checkout.amount_total === 0 && checkout.payment_intent == null
      && (checkout.payment_status === "paid" || checkout.payment_status === "no_payment_required")) return "paid";
  if (checkout.payment_status !== "paid") return "locked";
  const charge = checkout.payment_intent?.latest_charge;
  if (charge?.refunded === true || charge?.disputed === true || charge?.amount_refunded > 0) return "locked";
  return charge?.paid === true && charge.refunded === false &&
    charge.disputed === false && charge.amount_refunded === 0 ? "paid" : "unavailable";
}
