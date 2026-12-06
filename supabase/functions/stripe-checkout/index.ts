import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const DEFAULT_ORIGIN = "https://zhao-wu.com";
const LEGACY_ORIGIN = "https://stone-zhaowu-official.vercel.app";

type Runtime = {
  supabaseUrl?: string;
  supabaseSecretKey?: string;
  publishableKey?: string;
  origins?: string;
  stripeSecretKey?: string;
  stripePriceNovelVol1?: string;
};

function runtimeFromDeno(): Runtime {
  const D = (globalThis as { Deno?: { env: { get(name: string): string | undefined } } }).Deno;
  const env = D?.env;
  const jsonKey = (name: string, key = "default") => {
    try { return JSON.parse(env?.get(name) || "{}")[key] as string | undefined; } catch { return undefined; }
  };
  return {
    supabaseUrl: env?.get("SUPABASE_URL"),
    supabaseSecretKey: jsonKey("SUPABASE_SECRET_KEYS") || env?.get("SUPABASE_SERVICE_ROLE_KEY"),
    publishableKey: jsonKey("SUPABASE_PUBLISHABLE_KEYS") || env?.get("SUPABASE_ANON_KEY"),
    origins: env?.get("PUBLIC_SITE_ORIGINS"),
    stripeSecretKey: env?.get("STRIPE_SECRET_KEY"),
    stripePriceNovelVol1: env?.get("STRIPE_PRICE_NOVEL_VOL1"),
  };
}

function allowedOrigins(env: Runtime) {
  return new Set([
    DEFAULT_ORIGIN,
    LEGACY_ORIGIN,
    ...(env.origins || "").split(",").map((item) => item.trim()).filter(Boolean),
  ]);
}

function requestOrigin(req: Request, env: Runtime) {
  const origin = req.headers.get("origin") || "";
  if (allowedOrigins(env).has(origin)) return origin;
  try {
    const url = new URL(origin);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return origin;
  } catch { /* use default */ }
  return DEFAULT_ORIGIN;
}

function corsHeaders(req: Request, env: Runtime) {
  return {
    "Access-Control-Allow-Origin": requestOrigin(req, env),
    "Access-Control-Allow-Headers": "apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    Vary: "Origin",
  };
}

function json(req: Request, env: Runtime, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req, env), "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

function adminClient(env: Runtime) {
  if (!env.supabaseUrl || !env.supabaseSecretKey) return null;
  return createClient(env.supabaseUrl, env.supabaseSecretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

function validBrowserKey(req: Request, env: Runtime) {
  return !env.publishableKey || req.headers.get("apikey") === env.publishableKey;
}

export async function handle(req: Request, env: Runtime = runtimeFromDeno(), adminOverride?: ReturnType<typeof adminClient>): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req, env) });
  if (!validBrowserKey(req, env)) return json(req, env, { ok: false, error: { code: "CLIENT_KEY_REJECTED" } }, 401);
  if (req.method === "POST") return createNovelVol1Session(req, env);
  if (req.method !== "GET") return json(req, env, { ok: false, error: { code: "PAYMENT_LINKS_ONLY" } }, 405);

  const url = new URL(req.url);
  const sessionId = url.searchParams.get("session_id") || "";
  const accessKey = url.searchParams.get("access_key") || "";
  const byAccessKey = !sessionId && /^[A-Za-z0-9-]{20,100}$/.test(accessKey);
  if (!byAccessKey && !/^cs_(?:live|test)_[A-Za-z0-9]{10,200}$/.test(sessionId)) {
    return json(req, env, { ok: false, error: { code: "BAD_VERIFICATION_REQUEST" } }, 400);
  }

  const admin = adminOverride ?? adminClient(env);
  if (!admin) return json(req, env, { ok: false, error: { code: "PAYMENT_STORE_NOT_CONFIGURED" } }, 503);

  let entitlementQuery = admin
    .from("report_purchase_entitlements")
    .select("product_id,system_id,status,created_at,updated_at");
  const productFilter = url.searchParams.get("product") || "";
  entitlementQuery = byAccessKey
    ? entitlementQuery.eq("access_key", accessKey)
    : entitlementQuery.eq("checkout_session_id", sessionId);
  if (byAccessKey && productFilter === "novel-vol1") entitlementQuery = entitlementQuery.eq("product_id", "novel-vol1");
  if (byAccessKey) entitlementQuery = entitlementQuery.order("created_at", { ascending: false }).limit(1);
  const { data: rows, error } = byAccessKey
    ? await entitlementQuery
    : await entitlementQuery.maybeSingle();

  if (error) return json(req, env, { ok: false, error: { code: "PAYMENT_STORE_ERROR" } }, 502);
  const data = byAccessKey ? rows?.[0] : rows;
  if (!data) return json(req, env, { ok: true, paid: false, pending: true });
  if (data.status === "refunded") return json(req, env, { ok: true, paid: false, revoked: true, reason: "refunded", createdAt: data.created_at, updatedAt: data.updated_at });

  // The webhook's entitlement row is the fallback when Stripe cannot be queried.
  // If Stripe is available, keep checking for later refunds and disputes.
  if (data.status === "paid" && env.stripeSecretKey) {
    try {
      const stripeResponse = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=payment_intent.latest_charge`, {
        headers: { Authorization: `Bearer ${env.stripeSecretKey}` },
        cache: "no-store",
      });
      if (stripeResponse.ok) {
        const stripeSession = await stripeResponse.json() as {
          payment_status?: string;
          payment_intent?: { latest_charge?: { amount_refunded?: number; refunded?: boolean; disputed?: boolean } | string | null } | string | null;
        };
        const intent = typeof stripeSession.payment_intent === "object" ? stripeSession.payment_intent : null;
        const charge = intent && typeof intent.latest_charge === "object" ? intent.latest_charge : null;
        if (charge?.refunded || (charge?.amount_refunded ?? 0) > 0 || charge?.disputed) {
          return json(req, env, { ok: true, paid: false, revoked: true, reason: charge.disputed ? "disputed" : "refunded", createdAt: data.created_at, updatedAt: data.updated_at });
        }
        if (stripeSession.payment_status !== "paid") return json(req, env, { ok: true, paid: false, pending: true });
        return json(req, env, { ok: true, paid: true, pending: false, product: data.product_id, system: data.system_id, createdAt: data.created_at, updatedAt: data.updated_at, live: true });
      }
    } catch {
      // Fall back to the paid entitlement already recorded by the webhook.
    }
  }

  return json(req, env, {
    ok: true,
    paid: data.status === "paid",
    pending: data.status === "pending",
    product: data.product_id,
    system: data.system_id,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  });
}


async function createNovelVol1Session(req: Request, env: Runtime) {
  let body: { product?: string; access_key?: string } = {};
  try { body = await req.json() as { product?: string; access_key?: string }; } catch { return json(req, env, { ok: false, error: { code: "INVALID_JSON" } }, 400); }
  const accessKey = String(body.access_key || "").trim();
  if (body.product !== "novel-vol1" || !/^[A-Za-z0-9-]{20,100}$/.test(accessKey)) {
    return json(req, env, { ok: false, error: { code: "BAD_CHECKOUT_REQUEST" } }, 400);
  }
  const priceId = String(env.stripePriceNovelVol1 || "").trim();
  if (!/^price_[A-Za-z0-9]{10,200}$/.test(priceId)) {
    return json(req, env, { ok: false, error: { code: "PRICE_NOT_CONFIGURED" } }, 503);
  }
  if (!env.stripeSecretKey) return json(req, env, { ok: false, error: { code: "PAYMENT_STORE_NOT_CONFIGURED" } }, 503);

  const origin = requestOrigin(req, env);
  const success = `${origin}/serial/vol1?session_id={CHECKOUT_SESSION_ID}`;
  const cancel = `${origin}/serial/vol1`;
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", success);
  form.set("cancel_url", cancel);
  form.set("client_reference_id", `novel-vol1-${accessKey}`);
  form.set("metadata[series]", "novel-vol1");
  form.set("metadata[product]", "novel-vol1");
  form.set("payment_intent_data[metadata][series]", "novel-vol1");
  form.set("line_items[0][price]", priceId);
  form.set("line_items[0][quantity]", "1");

  let stripeResponse: Response;
  try {
    stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
      cache: "no-store",
    });
  } catch {
    return json(req, env, { ok: false, error: { code: "CHECKOUT_UNAVAILABLE" } }, 502);
  }
  const session = await stripeResponse.json().catch(() => ({})) as { url?: string; mode?: string };
  if (!stripeResponse.ok || typeof session.url !== "string" || session.mode === "subscription") {
    return json(req, env, { ok: false, error: { code: "CHECKOUT_UNAVAILABLE" } }, 502);
  }
  let parsed: URL;
  try { parsed = new URL(session.url); } catch { return json(req, env, { ok: false, error: { code: "CHECKOUT_UNAVAILABLE" } }, 502); }
  if (parsed.protocol !== "https:" || parsed.hostname !== "checkout.stripe.com") {
    return json(req, env, { ok: false, error: { code: "CHECKOUT_UNAVAILABLE" } }, 502);
  }
  return json(req, env, { ok: true, url: parsed.toString() });
}

const D = (globalThis as { Deno?: { serve(handler: (req: Request) => Response | Promise<Response>): void } }).Deno;
if (D?.serve) D.serve((req: Request) => handle(req));
