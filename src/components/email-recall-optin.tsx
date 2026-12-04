import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { SUPABASE_DIRECT_URL, SUPABASE_KEY } from "@/lib/supabase-config";

const endpoint = SUPABASE_DIRECT_URL + "/functions/v1/email-leads";
const cacheKey = "zhaowu:email-recall-enabled.v1";
let pending: Promise<boolean> | undefined;

async function status() {
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached !== null) return cached === "true";
  } catch { /* Storage is optional. */ }
  let enabled = false;
  try {
    const res = await fetch(endpoint + "?action=status", {headers:{apikey:SUPABASE_KEY},signal:AbortSignal.timeout(4000)});
    enabled = res.ok && (await res.json()).enabled === true;
  } catch { /* Keep the original experience. */ }
  try { sessionStorage.setItem(cacheKey,String(enabled)); } catch { /* Storage is optional. */ }
  return enabled;
}

export function useEmailRecallEnabled() {
  const [enabled,setEnabled] = useState(false);
  useEffect(() => {
    let mounted = true;
    pending ??= status().finally(() => { pending = undefined; });
    void pending.then(value => { if (mounted) setEnabled(value); });
    return () => { mounted = false; };
  }, []);
  return enabled;
}

export function EmailRecallOptIn({locale,system}:{locale:Locale;system:string}) {
  const [email,setEmail] = useState("");
  const [consent,setConsent] = useState(false);
  const [state,setState] = useState<"idle"|"busy"|"saved"|"error">("idle");
  const text = (hant:string,hans:string,en:string) => locale === "zh-Hant" ? hant : locale === "zh-Hans" ? hans : en;
  async function submit() {
    if (!consent || state === "busy") return;
    setState("busy");
    try {
      const res = await fetch(endpoint,{method:"POST",headers:{apikey:SUPABASE_KEY,"Content-Type":"application/json"},
        signal:AbortSignal.timeout(10000),body:JSON.stringify({email:email.trim(),locale:text("zh-Hant","zh-Hans","en"),system,consent:true})});
      setState(res.ok && (await res.json()).ok === true ? "saved" : "error");
    } catch { setState("error"); }
  }
  return <section data-email-recall className="mb-4 mt-4 border-t border-line/60 pt-4">
    <h3 className="font-display text-lg">{text("把結果閱讀提醒寄到信箱（選填）","把结果阅读提醒寄到邮箱（选填）","Email me reading reminders (optional)")}</h3>
    {state === "saved" ? <p role="status">{text("已收到，之後會寄 3 封提醒，可隨時退訂。","已收到，之后会寄 3 封提醒，可随时退订。","You’ll receive three reminders. Unsubscribe at any time.")}</p> : <>
      <input type="email" inputMode="email" autoComplete="email" aria-label={text("信箱地址","邮箱地址","Email address")}
        value={email} maxLength={254} placeholder={text("你的信箱地址","你的邮箱地址","Your email address")}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (e.currentTarget.validity.valid && email.trim()) void submit(); } }}
        onChange={e => setEmail(e.target.value)} className="mt-3 h-11 w-full rounded-md border border-line bg-transparent px-3 text-base" />
      <label className="flex min-h-11 items-center gap-2 py-2 text-sm">
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
        {text("我同意收到昭梧的閱讀提醒信，可隨時退訂。","我同意收到昭梧的阅读提醒信，可随时退订。","I agree to receive reading reminders from ZHAOWU. I can unsubscribe at any time.")}
      </label>
      <button type="button" disabled={!consent || !email.trim() || state === "busy"} onClick={() => void submit()}
        className="min-h-11 rounded-md border border-pine bg-transparent px-4 text-pine">{state === "busy" ? "…" : text("寄給我","寄给我","Send reminders")}</button>
      {state === "error" && <p role="alert">{text("請確認信箱地址，稍後再試。","请确认邮箱地址，稍后再试。","Check your address and try again.")}</p>}
    </>}
  </section>;
}
