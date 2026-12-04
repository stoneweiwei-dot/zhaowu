import { useEffect, useState } from "react";
import { pageHead } from "@/lib/route-meta";
import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";

export const Route = createFileRoute("/privacy")({ head: pageHead, component: PrivacyPage });

function PrivacyPage() {
  const [unsubscribed, setUnsubscribed] = useState(false);
  useEffect(() => {
    setUnsubscribed(new URLSearchParams(window.location.search).get("unsubscribed") === "1");
  }, []);
  const lang = unsubscribed ? document.documentElement.lang : "";
  return <>{unsubscribed && <p role="status" className="mx-auto max-w-3xl px-4 pt-4 text-sm">{lang === "zh-Hans" ? "已退订，之后不会再寄信。" : lang.startsWith("zh") ? "已退訂，之後不會再寄信。" : "You have unsubscribed and will receive no more emails."}</p>}<LegalPage doc="privacy" /></>;

}
