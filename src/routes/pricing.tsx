import { createFileRoute, Link } from "@tanstack/react-router";
import { baziReportViews } from "@/lib/bazi-report-copy";
import { useI18n } from "@/lib/i18n";
import priceList from "@/lib/public-report-prices.json";
import { pageHead } from "@/lib/route-meta";
import { MingShiXuanLink } from "@/components/ming-shi-xuan-link";
import { trackConversion } from "@/lib/observability/conversion-telemetry";

export const Route = createFileRoute("/pricing")({ head: pageHead, component: PricingPage });

function PricingPage() {
  const { locale } = useI18n();
  const label = locale === "zh-Hans" ? 1 : locale === "en" ? 2 : 0;
  const t = (tw: string, cn: string, en: string) => [tw, cn, en][label];
  const contents = {
    "/": Object.values(baziReportViews(locale)).map(({ label, description }) => `${label} · ${description}`).join(locale === "en" ? ". " : "。"),
    "/ziwei": t("從宮位與時限看性格、關係、事業與財務，以及各階段的重心。", "从宫位与时限看性格、关系、事业与财务，以及各阶段的重心。", "Palaces and timing periods frame the reading of character, relationships, career and finances."),
    "/qizheng": t("從七曜運行看性情、生活節奏，以及面對壓力時的反應。", "从七曜运行看性情、生活节奏，以及面对压力时的反应。", "The movements of the seven luminaries inform the reading of temperament, daily rhythms and responses to pressure."),
    "/astrology": t("本命行星、事業與資源、關係與家庭。行運解讀依已算出的相位與日期。", "本命行星、事业与资源、关系与家庭。行运解读依已算出的相位与日期。", "Natal planets, work and resources, relationships and family. Transit readings use the aspects and dates available for your chart."),
    "/indian-astrology": t("免費盤列出可判定的三層大運及起訖年月。付費解讀「家族與人生敘事」，包括家庭劇本底色與實際建議。", "免费盘列出可判定的三层大运及起讫年月。付费解读「家族与人生叙事」，包括家庭剧本底色与实际建议。", "The free chart shows the start and end of each active dasha period when birth-time accuracy allows. The paid Vedic astrology reading explores recurring family patterns and offers practical steps."),
    "/yizhangjing": t("「前四世來自哪一道」依序解讀年、月、日、時四宮；「四世合看」整理反覆出現的習性。缺出生時辰時只讀前三宮。報告可存於本機，在「我的紀錄」重讀。", "「前四世来自哪一道」依序解读年、月、日、时四宫；「四世合看」整理反复出现的习性。缺出生时辰时只读前三宫。报告可存于本机，在「我的记录」重读。", "The Four Lives reading follows the year, month, day and hour palaces, then brings them together to explore recurring habits. Without a birth time, it covers the first three palaces. You can revisit the locally saved reading in My history."),
    "/numerology": t("人生角色、五項天賦、容易卡在哪裡、真正的人生課題與現實行動。", "人生角色、五项天赋、容易卡在哪里、真正的人生课题与现实行动。", "Life role, five strengths, common sticking points, core life lesson and practical action."),
    "/human-design": t("現代體系（1987 年起）：類型、策略、內在權威、九大能量中心、已定義通道與人生角色。", "现代体系（1987 年起）：类型、策略、内在权威、九大能量中心、已定义通道与人生角色。", "Modern 1987 system: Type, Strategy, Inner Authority, nine centers, defined channels and Profile."),
  };
  return <main className="mx-auto max-w-2xl space-y-6 px-5 py-10" data-pricing-page>
    <h1 className="text-3xl">{t("命書價目", "命书价目", "Report prices")}</h1>
    <p className="font-display text-xl font-semibold text-ink" data-pricing-proposition>{t("八字完整命書 · A$24.90 · 單次 · 無訂閱", "八字完整命书 · A$24.90 · 单次 · 无订阅", "Full BaZi report · A$24.90 · one payment · no subscription")}</p>
    <p>{t("先免費排盤。想讀完整版時，再到對應的系統頁單次付費解鎖，不自動續費。", "先免费排盘。想读完整版时，再到对应的系统页单次付费解锁，不自动续费。", "Start with a free chart. When you want the full report, unlock it on the system page with a single payment. There is no automatic renewal.")}</p>
    <nav className="flex flex-wrap gap-3" aria-label={t("主要入口", "主要入口", "Quick links")}>
      <Link to="/" hash="birth-form" className="inline-flex min-h-11 items-center justify-center rounded-full bg-cinnabar px-5 py-2.5 text-sm font-medium text-cream shadow-sm transition hover:opacity-90" data-pricing-primary-cta onClick={() => trackConversion("content_cta_clicked", { source: "pricing_primary", destination: "birth_form" })}>{t("解鎖完整命書", "解锁完整命书", "Unlock the full report")}</Link>
      <Link to="/" hash="birth-form" className="inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-cream/90 px-5 py-2.5 text-sm font-medium text-ink transition hover:border-pine/50" data-pricing-secondary-cta onClick={() => trackConversion("content_cta_clicked", { source: "pricing_secondary", destination: "birth_form" })}>{t("免費排盤", "免费排盘", "Free chart")}</Link>
      <Link to="/sample-report" className="inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-cream/90 px-5 py-2.5 text-sm font-medium text-ink transition hover:border-pine/50" data-pricing-sample-cta onClick={() => trackConversion("content_cta_clicked", { source: "pricing_sample", destination: "sample_report" })}>{t("公開命書示例", "公开命书示例", "Sample report")}</Link>
    </nav>
    <MingShiXuanLink locale={locale} />
    <section aria-labelledby="pricing-systems-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
        <h2 id="pricing-systems-heading" className="text-xl">{t("選擇排盤系統", "选择排盘系统", "Choose a chart system")}</h2>
        <p className="w-full text-sm leading-6 text-ink-soft" data-system-guide>{t("初次來，先以八字定基調，再用紫微看全局；其餘系統是不同角度的旁證，不必一次全看。","初次来，先以八字定基调，再用紫微看全局；其余系统是不同角度的旁证，不必一次全看。","New here? Start with BaZi for the foundation, then Zi Wei for the wider picture. The rest are corroborating angles — no need to read them all at once.")}</p><span className="text-xs tracking-[0.12em] text-ink-mute">{t("完整版（澳幣）", "完整版（澳元）", "Full report (AUD)")}</span>
      </div>
      <div className="grid gap-3" data-pricing-cards>
        {priceList.systems.map(row => {
          const path = row.path as keyof typeof contents;
          return <article key={path} className="seal-border flex flex-col justify-between gap-4 rounded-xl bg-cream/90 p-5 sm:flex-row sm:items-center" data-pricing-card={path}>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="font-display text-lg font-semibold text-ink">{t(row.name["zh-Hant"], row.name["zh-Hans"], row.name.en)}</h3>
                <span className="font-display text-base font-semibold text-cinnabar" data-pricing-amount>{row.amount}</span>
              </div>
              <p className="text-sm leading-6 text-ink-soft">{contents[path]}</p>
            </div>
            <Link to={path} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-pine px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90" data-pricing-card-cta>
              {t("解鎖完整命書", "解锁完整命书", "Unlock the full report")}
            </Link>
          </article>;
        })}
      </div>
    </section>
    <p className="text-xs leading-5 text-ink-soft" data-pricing-currency-note>{t("結帳以澳幣 A$ 計價，支援支付寶與微信支付，金額以結帳頁為準。", "结账以澳元 A$ 计价，支持支付宝与微信支付，金额以结账页为准。", "Checkout is priced in Australian dollars (A$) with Alipay and WeChat Pay available; the checkout page amount is final.")}</p>
    <p className="text-xs leading-5 text-ink-soft">{t("單系統命書依地區幣別結帳：澳洲 A$24.90／A$14.90、中國 ¥108／¥68、其他地區 US$16.90／US$9.90（八字、紫微為前者，其餘系統為後者）；結帳頁顯示的幣別與金額即實際扣款。六系統套裝與連載卷一全本以澳幣結帳。","单系统命书依地区币种结账：澳洲 A$24.90／A$14.90、中国 ¥108／¥68、其他地区 US$16.90／US$9.90（八字、紫微为前者，其余系统为后者）；结账页显示的币种与金额即实际扣款。六系统套装与连载卷一全本以澳元结账。","Single-system reports check out in regional currency: Australia A$24.90/A$14.90, China ¥108/¥68, elsewhere US$16.90/US$9.90 (BaZi and Zi Wei are the first figure, other systems the second); the currency and amount on the checkout page are what you are charged. The six-system bundle and serial Volume 1 check out in AUD.")}</p>
    <section className="seal-border rounded-3xl bg-cream/90 p-6 space-y-2" data-bundle-compare>
      <h2 className="text-xl">{t("一次付清，永不自動續費","一次付清，永不自动续费","One payment. Never auto-renewed.")}</h2>
      <p className="text-sm leading-7 text-ink-soft">{t("光是八字（A$24.90）加紫微斗數（A$24.90）單買就要 A$49.80；六系統藏書套裝只要 A$39.90，比單買兩套還省 A$9.90，其餘系統等於免費附上。所有命書都是單次解鎖、永久重讀，沒有訂閱、沒有自動扣款。","光是八字（A$24.90）加紫微斗数（A$24.90）单买就要 A$49.80；六系统藏书套装只要 A$39.90，比单买两套还省 A$9.90，其余系统等于免费附上。所有命书都是单次解锁、永久重读，没有订阅、没有自动扣款。","BaZi (A$24.90) plus Zi Wei (A$24.90) alone cost A$49.80 bought separately. The six-system bundle is A$39.90 — A$9.90 less than those two, with the rest included. Every report is a one-time unlock you can re-read forever: no subscription, no auto-charge.")}</p>
    </section>
    <p>{t(`${priceList.bundle} 的六系統套裝與 A$9.90 的連載卷一全本為個別販售的產品。`, `${priceList.bundle} 的六系统套装与 A$9.90 的连载卷一全本为单独销售的产品。`, `The ${priceList.bundle} six-system bundle and A$9.90 serial Volume 1 (complete) are sold separately.`)}</p>
    <section className="space-y-2">
      <h2 className="text-xl">{t("計算依據", "计算依据", "How the charts are calculated")}</h2>
      <p>{t("八字依出生年月日時排四柱，按節氣定月。啟用真太陽時且出生時間已知時，會先校正時間。印度占星採整宮制，預設使用 Lahiri 近似值。生命靈數逐步加總出生日期的數字，盤中可看每一步。", "八字依出生年月日时排四柱，按节气定月。启用真太阳时且出生时间已知时，会先校正时间。印度占星采用整宫制，默认使用 Lahiri 近似值。生命灵数逐步加总出生日期的数字，盘中可看每一步。", "BaZi uses the birth year, month, day and hour for its Four Pillars. Solar terms mark the month boundaries. When the birth time is known and true solar time is enabled, the time is corrected first. Vedic astrology uses whole-sign houses and a Lahiri approximation by default. Numerology shows how the birth-date digits add up to the life number.")}</p>
    </section>
    <section className="space-y-2">
      <h2 className="text-xl">{t("再次開啟報告", "再次打开报告", "Reopening your report")}</h2>
      <p>{t("請保留付款時的瀏覽器網站資料。下次用同一瀏覽器開啟該系統時，網站可用其中的付款憑證核對解鎖權限。", "请保留付款时的浏览器网站数据。下次用同一浏览器打开该系统时，网站可用其中的付款凭证核对解锁权限。", "Keep the site data in the browser you use to pay. When you reopen that system in the same browser, the site can use the saved purchase key to check your access.")}</p>
      <Link className="underline" to="/terms">{t("退款與客服請見服務條款", "退款与客服请见服务条款", "Read the terms for refunds and support")}</Link>
    </section>
  </main>;
}
