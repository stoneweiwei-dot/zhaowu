export function emailRecallEnabled(env: { RESEND_API_KEY?: string; EMAIL_FROM?: string }) {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

export const systems = {
  bazi: ["/", "八字四柱與日主", "the four pillars and day master"],
  ziwei: ["/ziwei", "紫微命盤與星曜落宮", "the Zi Wei chart and star placements"],
  qizheng: ["/qizheng", "七政四餘的星曜位置", "the planetary placements in Qi Zheng Si Yu"],
  western: ["/astrology", "西洋星盤的行星落位", "planetary placements in the Western chart"],
  indian: ["/indian-astrology", "印度星盤的行星落位", "planetary placements in the Indian chart"],
  palm: ["/yizhangjing", "一掌經的基本推算結果", "the basic Yizhangjing calculation"],
  numerology: ["/numerology", "生命靈數的基本數字", "the core numerology numbers"],
} as const;

export function recallEmail(day: 1 | 3 | 7, locale: string, system: keyof typeof systems, unsubscribe: string) {
  const zh = locale === "zh-Hant" || locale === "zh-Hans";
  const [path, chinese, english] = systems[system];
  const subject = zh
    ? {1:"再看一次免費概要",3:"從樣本讀懂報告",7:"留給下次閱讀的入口"}[day]
    : {1:"Revisit your free overview",3:"Read a sample report",7:"Your links for future reading"}[day];
  const intro = zh ? `免費結果包含${chinese}。` : `The free overview includes ${english}.`;
  const footer = zh ? "你收到這封信是因為在昭梧勾選了接收。" : "You received this email because you opted in at ZHAOWU.";
  const links = [
    [zh ? "閱讀樣本報告" : "Read a sample report", "https://zhao-wu.com/sample-report"],
    [zh ? "回到系統，查看解鎖選項" : "Return to the system and explore unlock options", "https://zhao-wu.com" + path],
    [zh ? "退訂" : "Unsubscribe", unsubscribe],
  ];
  return {subject, text: [intro, ...links.slice(0,2).map(([label,url]) => label + " — " + url), footer, links[2].join(" — ")].join("\n\n"),
    html: `<h1>${subject}</h1><p>${intro}</p>` + links.map(([label,url],i) => (i === 2 ? `<p>${footer}</p>` : "") + `<p><a href="${url.replaceAll("&","&amp;").replaceAll('"',"&quot;")}">${label}</a></p>`).join("")};
}
