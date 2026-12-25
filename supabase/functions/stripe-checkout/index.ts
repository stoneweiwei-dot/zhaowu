import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const DEFAULT_ORIGIN = "https://zhao-wu.com";
const NOVEL_ORIGIN = "https://novel.zhao-wu.com";
const LEGACY_ORIGIN = "https://stone-zhaowu-official.vercel.app";

type Runtime = {
  supabaseUrl?: string;
  supabaseSecretKey?: string;
  publishableKey?: string;
  origins?: string;
  stripeSecretKey?: string;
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
  };
}

function allowedOrigins(env: Runtime) {
  return new Set([
    DEFAULT_ORIGIN,
    NOVEL_ORIGIN,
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
    "Access-Control-Allow-Methods": "GET, OPTIONS",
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
  if (req.method !== "GET") return json(req, env, { ok: false, error: { code: "PAYMENT_LINKS_ONLY" } }, 405);

  const url = new URL(req.url);
  // Capability probe: the quiz paywall only sends buyers to Stripe once this
  // backend (with quiz-result entitlement support) is deployed.
  if (url.searchParams.get("capability") === "quiz-result") {
    return json(req, env, { ok: true, capability: true, product: "quiz-result" });
  }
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
    .select("product_id,system_id,status,created_at,updated_at,checkout_session_id");
  const productFilter = url.searchParams.get("product") || "";
  entitlementQuery = byAccessKey
    ? entitlementQuery.eq("access_key", accessKey)
    : entitlementQuery.eq("checkout_session_id", sessionId);
  if (byAccessKey) {
    entitlementQuery = productFilter === "novel-vol1" || productFilter === "quiz-result"
      ? entitlementQuery.eq("product_id", productFilter)
      : entitlementQuery.neq("product_id", "novel-vol1").neq("product_id", "quiz-result");
    entitlementQuery = entitlementQuery.order("created_at", { ascending: false }).limit(1);
  }
  const { data: rows, error } = byAccessKey
    ? await entitlementQuery
    : await entitlementQuery.maybeSingle();

  if (error) return json(req, env, { ok: false, error: { code: "PAYMENT_STORE_ERROR" } }, 502);
  const data = byAccessKey ? rows?.[0] : rows;
  if (!data) return json(req, env, { ok: true, paid: false, pending: true });
  if (data.status === "refunded") return json(req, env, { ok: true, paid: false, revoked: true, reason: "refunded", createdAt: data.created_at, updatedAt: data.updated_at });

  // The webhook's entitlement row is the fallback when Stripe cannot be queried.
  // If Stripe is available, keep checking for later refunds and disputes.
  const verifiedSessionId = data.checkout_session_id;
  if (data.status === "paid" && env.stripeSecretKey) {
    if (typeof verifiedSessionId !== "string" || !/^cs_(?:live|test)_[A-Za-z0-9]{10,200}$/.test(verifiedSessionId)) {
      return json(req, env, { ok: false, error: { code: "PAYMENT_STORE_ERROR" } }, 502);
    }
    try {
      const stripeResponse = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(verifiedSessionId)}?expand[]=payment_intent.latest_charge`, {
        headers: { Authorization: `Bearer ${env.stripeSecretKey}` },
        cache: "no-store",
      });
      if (stripeResponse.ok) {
        const stripeSession = await stripeResponse.json() as {
          payment_status?: string;
          amount_total?: number;
          payment_intent?: { latest_charge?: { amount_refunded?: number; refunded?: boolean; disputed?: boolean } | string | null } | string | null;
        };
        const intent = typeof stripeSession.payment_intent === "object" ? stripeSession.payment_intent : null;
        const charge = intent && typeof intent.latest_charge === "object" ? intent.latest_charge : null;
        if (charge?.refunded || (charge?.amount_refunded ?? 0) > 0 || charge?.disputed) {
          return json(req, env, { ok: true, paid: false, revoked: true, reason: charge.disputed ? "disputed" : "refunded", createdAt: data.created_at, updatedAt: data.updated_at });
        }
        const freeOrder = stripeSession.amount_total === 0 && stripeSession.payment_intent == null
          && stripeSession.payment_status === "no_payment_required";
        if (stripeSession.payment_status !== "paid" && !freeOrder) return json(req, env, { ok: true, paid: false, pending: true });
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


const D = (globalThis as { Deno?: { serve(handler: (req: Request) => Response | Promise<Response>): void } }).Deno;
if (D?.serve) D.serve((req: Request) => handle(req));
