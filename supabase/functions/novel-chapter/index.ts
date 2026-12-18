import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import { paymentState, serveChapter } from "./handler.mjs";

function keyValue(name: string) {
  try { return JSON.parse(Deno.env.get(name) || "{}").default as string | undefined; }
  catch { return undefined; }
}
const url = Deno.env.get("SUPABASE_URL");
const serviceKey = keyValue("SUPABASE_SECRET_KEYS") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const clientKey = keyValue("SUPABASE_PUBLISHABLE_KEYS") || Deno.env.get("SUPABASE_ANON_KEY");
const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
const admin = url && serviceKey ? createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
}) : null;
const origins = new Set(["https://zhao-wu.com", "https://www.zhao-wu.com", "https://novel.zhao-wu.com"]);

Deno.serve((request: Request) => serveChapter(request, {
  origins,
  clientKey,
  ready: Boolean(admin),
  async lookup(credentials: { accessKey?: string; sessionId?: string }) {
    if (!admin) throw new Error("unavailable");
    const query = admin.from("report_purchase_entitlements")
      .select("product_id,status,checkout_session_id,amount_cents,currency,stripe_event_id,payment_intent_id").eq("product_id", "novel-vol1");
    const result = credentials.sessionId
      ? await query.eq("checkout_session_id", credentials.sessionId).maybeSingle()
      : await query.eq("access_key", credentials.accessKey).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (result.error) throw new Error("unavailable");
    return result.data;
  },
  async checkPayment(sessionId: string) {
    // Existing production checkout trusts the verified webhook row when the
    // optional read-only Stripe key is absent. It also revokes on charge.refunded.
    if (!stripeKey) return "paid";
    const response = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=payment_intent.latest_charge`,
      { headers: { Authorization: `Bearer ${stripeKey}` }, signal: AbortSignal.timeout(7000), cache: "no-store", redirect: "error" },
    );
    if (!response.ok) return "unavailable";
    return paymentState(await response.json(), sessionId);
  },
  async chapterExists(chapterId = "vol1/ch04") {
    if (!admin) return false;
    const { data, error } = await admin.from("novel_paid_chapters").select("chapter_id")
      .eq("chapter_id", chapterId).maybeSingle();
    return !error && Boolean(data?.chapter_id);
  },
  async readChapter(chapterId = "vol1/ch04") {
    if (!admin) return null;
    const { data, error } = await admin.from("novel_paid_chapters").select("body,body_en,hidden")
      .eq("chapter_id", chapterId).maybeSingle();
    if (error || !data?.body) return null;
    return { body: data.body, bodyEn: data.body_en ?? null, hidden: Boolean(data.hidden) };
  },
}));
