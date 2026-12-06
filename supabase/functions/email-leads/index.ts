import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { emailRecallEnabled, systems } from "../_shared/recall-email-templates.ts";

const headers = {"Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"apikey, authorization, content-type", "Access-Control-Allow-Methods":"GET, POST, OPTIONS", "Cache-Control":"no-store"};
const json = (body: unknown, status = 200) => Response.json(body, {status, headers});

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, {headers});
  const query = new URL(req.url).searchParams;
  const enabled = emailRecallEnabled({RESEND_API_KEY:Deno.env.get("RESEND_API_KEY"), EMAIL_FROM:Deno.env.get("EMAIL_FROM")});
  if (req.method === "GET" && query.get("action") === "status") return json({enabled});
  const db = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if (["GET","POST"].includes(req.method) && query.get("action") === "unsubscribe") {
    const token = query.get("token") ?? "";
    if (/^[0-9a-f]{64}$/.test(token)) {
      const {error} = await db().from("email_leads").update({unsubscribed_at:new Date().toISOString()}).eq("unsubscribe_token",token).is("unsubscribed_at",null);
      if (error) return json({ok:false},503);
    }
    return req.method === "GET" ? new Response(null,{status:302,headers:{...headers,Location:"https://zhao-wu.com/privacy?unsubscribed=1","Referrer-Policy":"no-referrer"}}) : json({ok:true});
  }
  if (req.method !== "POST") return json({ok:false},405);
  if (!enabled) return json({ok:false,error:"DISABLED"},503);
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if ((body?.action ?? "subscribe") !== "subscribe" || body?.consent !== true || email.length > 254 ||
      !/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(email) || !["zh-Hant","zh-Hans","en"].includes(body.locale) ||
      !Object.hasOwn(systems,body.system)) return json({ok:false},400);
  const {data,error} = await db().rpc("subscribe_email_lead",{address:email,language:body.locale,chart_system:body.system});
  return error ? json({ok:false},503) : data ? json({ok:true}) : json({ok:false,error:"RATE_LIMITED"},429);
});
