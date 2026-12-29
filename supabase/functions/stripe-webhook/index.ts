import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const WEBHOOK_TOKEN_SHA256 = "092ba513b79119e1a8b6340fe041ea4e6111fbff3ee653b0f6a346d5c87b60d0";

const PAYMENT_LINKS = Object.freeze({
  // Current and legacy one-time Payment Links for single-system reports.
  plink_1UP3HWFAzopdCCaxkt9pGy9Z: { product: "system", system: "bazi", amount: 499 },
  plink_1UPlUXFAzopdCCaxV59sdJfq: { product: "system", system: "bazi", amount: 990 },
  // 2026-10-19 current fixed-local links.
  plink_1USFDVFAzopdCCaxPfQyQj5c: { product: "system", system: "bazi", amount: 1690, amounts: { usd: 1690, aud: 2490, cny: 10800 } },
  plink_1USFDLFAzopdCCaxvBb5LiS3: { product: "system", system: "ziwei", amount: 1690, amounts: { usd: 1690, aud: 2490, cny: 10800 } },
  // Immediately previous USD links remain registered for already-open checkout recovery.
  plink_1URIwkFAzopdCCax8ZVKkNPH: { product: "system", system: "bazi", amount: 1999 },
  plink_1URIxFFAzopdCCaxRrt9wTyH: { product: "system", system: "ziwei", amount: 1999 },
  // 2026-10-11 repriced public links; legacy links remain accepted for already-open checkouts.
  plink_1UP3ogFAzopdCCaxRqhS5z8P: { product: "system", system: "ziwei", amount: 990 },
  plink_1UP3oiFAzopdCCaxM1vyKYB4: { product: "system", system: "qizheng", amount: 990, amounts: { usd: 990, aud: 1490, cny: 6800 } },
  plink_1UP3okFAzopdCCaxZRHjxXQj: { product: "system", system: "western", amount: 990, amounts: { usd: 990, aud: 1490, cny: 6800 } },
  plink_1UP3omFAzopdCCaxhAkQByg2: { product: "system", system: "indian", amount: 990, amounts: { usd: 990, aud: 1490, cny: 6800 } },
  plink_1UP3ooFAzopdCCaxurLK18pw: { product: "system", system: "palm", amount: 990, amounts: { usd: 990, aud: 1490, cny: 6800 } },
  plink_1UP3oqFAzopdCCaxqwVUMqQZ: { product: "system", system: "numerology", amount: 990, amounts: { usd: 990, aud: 1490, cny: 6800 } },
  // 2026-11-24 藏書六系統套裝（A$39.90 / US$26.90 / ¥168）。
  plink_1UfFodFAzopdCCaxGspp7VGQ: { product: "bundle", system: null, amount: 2690, amounts: { usd: 2690, aud: 3990, cny: 16800 } },
  // 2026-11-27 A$39.90 bundle link (Stone). The US$26.90 link above stays registered for already-open checkouts.
  plink_1UgCyHFAzopdCCaxmKlvAkVT: { product: "bundle", system: null, amount: 3990, amounts: { aud: 3990, usd: [] } },
  plink_1UNco8FAzopdCCaxNMJ9EbUo: { product: "system", system: "ziwei", amount: 499 },
  plink_1UNcoFFAzopdCCaxZFDm86Ni: { product: "system", system: "qizheng", amount: 499 },
  plink_1UNcoMFAzopdCCax4OxJPpiR: { product: "system", system: "western", amount: 499 },
  plink_1UNcoYFAzopdCCaxtjG131VI: { product: "system", system: "indian", amount: 499 },
  plink_1UNcohFAzopdCCaxHJvn5hZv: { product: "system", system: "palm", amount: 499 },
  plink_1UNcooFAzopdCCaxtCLspxXX: { product: "system", system: "numerology", amount: 499 },
  // 2026-12-25 測驗完整結果解鎖 A$14.90 AUD only.
  plink_1UqNCWFAzopdCCaxvG7nYSPM: { product: "quiz-result", system: null, amount: 1490, amounts: { aud: 1490, usd: [] } },
} as const);

const NOVEL_VOL1_PAYMENT_LINK_ID = "plink_1UjqpvFAzopdCCaxMnbC1mGM";

type PaymentLinkId = keyof typeof PAYMENT_LINKS;

type PaymentDefinition = {
  system: string | null;
  amount: number;
  amounts?: Partial<Record<string, number | readonly number[]>>;
};

function expectedAmounts(definition: PaymentDefinition | undefined, currency: string): readonly number[] {
  if (!definition) return [];
  const configured = definition.amounts?.[currency] ?? (currency === "usd" ? definition.amount : undefined);
  if (configured === undefined) return [];
  return Array.isArray(configured) ? configured : [configured];
}

function secretFromJson(name: string) {
  try { return JSON.parse(Deno.env.get(name) || "{}").default as string | undefined; } catch { return undefined; }
}

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function paymentLinkId(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value) return String((value as { id?: unknown }).id ?? "");
  return "";
}


function parseNovelVol1AccessKey(clientReference: string): string | null {
  const raw = String(clientReference || "").trim();
  const prefix = "novel-vol1-";
  if (!raw.startsWith(prefix)) return null;
  const accessKey = raw.slice(prefix.length);
  if (!/^[A-Za-z0-9-]{20,100}$/.test(accessKey)) return null;
  return accessKey;
}

function novelVol1AccessKey(session: { metadata?: Record<string, unknown>; client_reference_id?: unknown }, linkId: string) {
  // Stripe copies the Payment Link's metadata to its Checkout Sessions.
  // The customer can change the reference in the URL, so it only identifies the browser.
  if (linkId && linkId !== NOVEL_VOL1_PAYMENT_LINK_ID) return null;
  if (session.metadata?.series !== "novel-vol1" || session.metadata?.product !== "novel-vol1") return null;
  return parseNovelVol1AccessKey(String(session.client_reference_id || ""));
}

export async function handle(req: Request) {
  if (req.method !== "POST") return response({ ok: false }, 405);

  const token = new URL(req.url).searchParams.get("key") || "";
  const tokenHash = token ? await sha256Hex(token) : "";
  if (!tokenHash || !safeEqual(tokenHash, WEBHOOK_TOKEN_SHA256)) {
    return response({ ok: false, error: "INVALID_WEBHOOK_TOKEN" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseSecret = secretFromJson("SUPABASE_SECRET_KEYS") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !supabaseSecret) return response({ ok: false, error: "PAYMENT_STORE_NOT_CONFIGURED" }, 503);

  let event: Record<string, any>;
  try { event = await req.json(); } catch { return response({ ok: false, error: "INVALID_JSON" }, 400); }

  const eventType = String(event.type || "");
  if (!["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed", "charge.refunded"].includes(eventType)) {
    return response({ ok: true, ignored: true });
  }
  if (event.livemode !== true || !/^evt_[A-Za-z0-9_]+$/.test(String(event.id || ""))) {
    return response({ ok: false, error: "INVALID_LIVE_EVENT" }, 400);
  }

  if (eventType === "charge.refunded") {
    const charge = event.data?.object ?? {};
    const paymentIntent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    if (typeof paymentIntent !== "string" || !/^pi_[A-Za-z0-9]{10,200}$/.test(paymentIntent)) {
      return response({ ok: false, error: "INVALID_REFUND_EVENT" }, 400);
    }
    const admin = createClient(supabaseUrl, supabaseSecret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: session, error: lookupError } = await admin
      .from("report_purchase_entitlements")
      .select("checkout_session_id")
      .eq("payment_intent_id", paymentIntent)
      .maybeSingle();
    if (lookupError) return response({ ok: false, error: "ENTITLEMENT_READ_FAILED" }, 500);
    if (!session) return response({ ok: true, ignored: "UNKNOWN_PAYMENT_INTENT" });
    const { error: updateError } = await admin.from("report_purchase_entitlements").update({
      status: "refunded",
      stripe_event_id: String(event.id),
      updated_at: new Date().toISOString(),
    }).eq("checkout_session_id", session.checkout_session_id);
    if (updateError) return response({ ok: false, error: "ENTITLEMENT_WRITE_FAILED" }, 500);
    return response({ ok: true, status: "refunded" });
  }

  const session = event.data?.object ?? {};
  const sessionId = String(session.id || "");
  const linkId = paymentLinkId(session.payment_link) as PaymentLinkId;
  const definition = PAYMENT_LINKS[linkId] as PaymentDefinition | undefined;
  const accessKey = String(session.client_reference_id || "").trim();
  const currency = String(session.currency || "").toLowerCase();
  if (session.client_reference_id == null || session.client_reference_id === "") {
    const directBundle = session.metadata?.system === "bundle" || linkId === "plink_1UgCyHFAzopdCCaxmKlvAkVT";
    if (!directBundle || session.livemode !== true || !/^cs_live_[A-Za-z0-9]{10,200}$/.test(sessionId)
      || session.mode !== "payment" || session.payment_status !== "paid"
      || eventType === "checkout.session.async_payment_failed" || currency !== "aud" || session.amount_total !== 3990) {
      return response({ ok: false, error: "INVALID_CHECKOUT_SESSION" }, 400);
    }
    const admin = createClient(supabaseUrl, supabaseSecret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await admin.from("report_purchase_entitlements").select("status")
      .eq("checkout_session_id", sessionId).maybeSingle();
    if (error) return response({ ok: false, error: "ENTITLEMENT_READ_FAILED" }, 500);
    if (data?.status === "refunded") return response({ ok: true, ignored: "ALREADY_REFUNDED" });
    if (data?.status === "paid") return response({ ok: true, ignored: "ALREADY_PAID" });
    // Browser-generated access keys have no verified Auth account association in the current schema.
    console.warn("Direct bundle skipped: no verified account-to-access-key binding", event.id);
    return response({ ok: true, skipped: "NO_VERIFIED_ACCESS_KEY" });
  }

  const novelAccessKey = novelVol1AccessKey(session, linkId);
  if (novelAccessKey) {
    const amount = session.amount_total;
    const fullyDiscounted = amount === 0 && session.amount_subtotal === 990
      && session.total_details?.amount_discount === 990;
    if (
      !/^cs_live_[A-Za-z0-9]{10,200}$/.test(sessionId)
      || session.livemode !== true
      || session.mode !== "payment"
      || currency !== "aud"
      || (amount !== 990 && !fullyDiscounted)
    ) {
      return response({ ok: false, error: "INVALID_CHECKOUT_SESSION" }, 400);
    }
    const paid = eventType === "checkout.session.async_payment_succeeded"
      || (eventType === "checkout.session.completed"
        && (session.payment_status === "paid" || session.payment_status === "no_payment_required"));
    const failed = eventType === "checkout.session.async_payment_failed";
    const nextStatus = paid ? "paid" : failed ? "failed" : "pending";
    const admin = createClient(supabaseUrl, supabaseSecret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: existing, error: readError } = await admin
      .from("report_purchase_entitlements")
      .select("status")
      .eq("checkout_session_id", sessionId)
      .maybeSingle();
    if (readError) return response({ ok: false, error: "ENTITLEMENT_READ_FAILED" }, 500);
    if (existing?.status === "refunded") return response({ ok: true, ignored: "ALREADY_REFUNDED" });
    const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    if (existing?.status === "paid") return response({ ok: true, ignored: nextStatus === "paid" ? "ALREADY_PAID" : "STALE_NONPAID_EVENT" });
    const { error } = await admin.from("report_purchase_entitlements").upsert({
      checkout_session_id: sessionId,
      stripe_event_id: String(event.id),
      access_key: novelAccessKey,
      product_id: "novel-vol1",
      entitlement_scope: "novel-vol1",
      system_id: null,
      amount_cents: amount,
      currency,
      ...(typeof paymentIntentId === "string" && /^pi_[A-Za-z0-9]{10,200}$/.test(paymentIntentId) ? { payment_intent_id: paymentIntentId } : {}),
      status: nextStatus,
      updated_at: new Date().toISOString(),
    }, { onConflict: "checkout_session_id" });
    if (error) return response({ ok: false, error: "ENTITLEMENT_WRITE_FAILED" }, 500);
    return response({ ok: true, status: nextStatus });
  }

  const allowedAmounts = expectedAmounts(definition, currency);
  const amount = Number(session.amount_total);
  // Owner 2026-12-13: a 100%-off promo (ZHAOWU2026) unlocks every product; the list price must still match.
  const fullyDiscounted = amount === 0
    && allowedAmounts.includes(Number(session.amount_subtotal))
    && Number(session.total_details?.amount_discount) === Number(session.amount_subtotal);

  if (
    !/^cs_live_[A-Za-z0-9]{10,200}$/.test(sessionId)
    || !definition
    || !/^[A-Za-z0-9-]{20,100}$/.test(accessKey)
    || !Number.isInteger(amount)
    || (!allowedAmounts.includes(amount) && !fullyDiscounted)
  ) {
    return response({ ok: false, error: "INVALID_CHECKOUT_SESSION" }, 400);
  }

  const paid = eventType === "checkout.session.async_payment_succeeded"
    || (eventType === "checkout.session.completed"
      && (session.payment_status === "paid" || (fullyDiscounted && session.payment_status === "no_payment_required")));
  const failed = eventType === "checkout.session.async_payment_failed";
  const nextStatus = paid ? "paid" : failed ? "failed" : "pending";

  const admin = createClient(supabaseUrl, supabaseSecret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: existing, error: readError } = await admin
    .from("report_purchase_entitlements")
    .select("status")
    .eq("checkout_session_id", sessionId)
    .maybeSingle();
  if (readError) return response({ ok: false, error: "ENTITLEMENT_READ_FAILED" }, 500);
  if (existing?.status === "refunded") return response({ ok: true, ignored: "ALREADY_REFUNDED" });
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (existing?.status === "paid" && nextStatus !== "paid") return response({ ok: true, ignored: "STALE_NONPAID_EVENT" });

  const { error } = await admin.from("report_purchase_entitlements").upsert({
    checkout_session_id: sessionId,
    stripe_event_id: String(event.id),
    access_key: accessKey,
    product_id: definition.product,
    entitlement_scope: definition.product === "quiz-result" ? "all-quizzes" : definition.product === "bundle" ? "system" : definition.product,
    system_id: definition.system,
    amount_cents: amount,
    currency,
    ...(typeof paymentIntentId === "string" && /^pi_[A-Za-z0-9]{10,200}$/.test(paymentIntentId) ? { payment_intent_id: paymentIntentId } : {}),
    status: nextStatus,
    updated_at: new Date().toISOString(),
  }, { onConflict: "checkout_session_id" });

  if (error) return response({ ok: false, error: "ENTITLEMENT_WRITE_FAILED" }, 500);
  return response({ ok: true, status: nextStatus });
}

Deno.serve(handle);
