import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { timingSafeEqual } from "node:crypto";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { emailRecallEnabled, recallEmail } from "../_shared/recall-email-templates.ts";

const digest = (text: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
Deno.serve(async req => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const [expected, actual] = await Promise.all([digest("Bearer " + key), digest(req.headers.get("Authorization") ?? "")]);
  if (!key || !timingSafeEqual(new Uint8Array(expected), new Uint8Array(actual))) return Response.json({ok:false},{status:401});
  if (req.method !== "POST") return Response.json({ok:false},{status:405});
  const env = {RESEND_API_KEY:Deno.env.get("RESEND_API_KEY"), EMAIL_FROM:Deno.env.get("EMAIL_FROM")};
  if (!emailRecallEnabled(env)) return Response.json({skipped:"DISABLED"});
  const url = Deno.env.get("SUPABASE_URL")!;
  const db = createClient(url,key);
  const cutoff = (days:number) => new Date(Date.now() - days * 86400000).toISOString();
  // Take one snapshot so advancing a lead cannot enqueue its next email in this run.
  const due = [
    `and(sent_d1_at.is.null,consent_at.lte.${cutoff(1)})`,
    `and(sent_d1_at.not.is.null,sent_d3_at.is.null,consent_at.lte.${cutoff(3)})`,
    `and(sent_d3_at.not.is.null,sent_d7_at.is.null,consent_at.lte.${cutoff(7)})`,
  ];
  const {data,error} = await db.from("email_leads").select("id,consent_at,sent_d1_at,sent_d3_at").is("unsubscribed_at",null)
    .or(due.join(",")).order("consent_at").limit(80);
  if (error) return Response.json({error:"QUERY_FAILED"},{status:503});
  let sent = 0, failed = 0;
  for (const lead of data) {
    const day = !lead.sent_d1_at ? 1 : !lead.sent_d3_at ? 3 : 7;
    const column = `sent_d${day}_at`;
    const current = () => db.from("email_leads");
    try {
      const row = await current().select("email,locale,system,unsubscribe_token").eq("id",lead.id)
        .eq("consent_at",lead.consent_at).is("unsubscribed_at",null).is(column,null).maybeSingle();
      if (row.error) { failed++; continue; }
      if (!row.data) continue;
      const {email,locale,system,unsubscribe_token} = row.data;
      const unsubscribe = url + "/functions/v1/email-leads?action=unsubscribe&token=" + encodeURIComponent(unsubscribe_token);
      const message = recallEmail(day,locale,system,unsubscribe);
      const response = await fetch("https://api.resend.com/emails", {method:"POST",headers:{
        Authorization:"Bearer " + env.RESEND_API_KEY,"Content-Type":"application/json",
        "Idempotency-Key": [lead.id,lead.consent_at,day].join("/"),
      }, body:JSON.stringify({...message,from:env.EMAIL_FROM,to:[email],headers:{"List-Unsubscribe":"<" + unsubscribe + ">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}})});
      await response.body?.cancel();
      if (!response.ok) { failed++; continue; }
      const update = await current().update({[column]:new Date().toISOString()}).eq("id",lead.id).eq("consent_at",lead.consent_at);
      if (update.error) failed++; else sent++;
    } catch { failed++; }
    finally { await new Promise(resolve => setTimeout(resolve, 550)); }
  }
  return Response.json({sent,failed},{status:failed ? 502 : 200});
});
