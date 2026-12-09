import { createFileRoute, Link } from "@tanstack/react-router";
import { baziReportViews } from "@/lib/bazi-report-copy";
import { useI18n } from "@/lib/i18n";
import { pageHead } from "@/lib/route-meta";

export const Route = createFileRoute("/pricing")({ head: pageHead, component: PricingPage });

const systems = [
  ["/", "八字", "八字", "BaZi", "A$24.90"],
  ["/ziwei", "紫微斗數", "紫微斗数", "Zi Wei Dou Shu", "A$24.90"],
  ["/qizheng", "七政", "七政", "Seven Luminaries", "A$14.90"],
  ["/astrology", "西洋占星", "西洋占星", "Western astrology", "A$14.90"],
  ["/indian-astrology", "印度占星", "印度占星", "Vedic astrology", "A$14.90"],
  ["/yizhangjing", "一掌經", "一掌经", "One-Palm reading", "A$14.90"],
  ["/numerology", "生命靈數", "生命灵数", "Numerology", "A$14.90"],
] as const;

function PricingPage() {
  const { locale } = useI18n();
  const label = locale === "zh-Hans" ? 2 : locale === "en" ? 3 : 1;
  const t = (tw: string, cn: string, en: string) => [tw, cn, en][label - 1];
  const contents = {
    "/": Object.values(baziReportViews(locale)).map(({ label, description }) => `${label} · ${description}`).join(locale === "en" ? ". " : "。"),
    "/ziwei": t("從宮位與時限看性格、關係、事業與財務，以及各階段的重心。", "从宫位与时限看性格、关系、事业与财务，以及各阶段的重心。", "Palaces and timing periods frame the reading of character, relationships, career and finances."),
    "/qizheng": t("從七曜運行看性情、生活節奏，以及面對壓力時的反應。", "从七曜运行看性情、生活节奏，以及面对压力时的反应。", "The movements of the seven luminaries inform the reading of temperament, daily rhythms and responses to pressure."),
    "/astrology": t("本命行星、事業與資源、關係與家庭。行運解讀依已算出的相位與日期。", "本命行星、事业与资源、关系与家庭。行运解读依已算出的相位与日期。", "Natal planets, work and resources, relationships and family. Transit readings use the aspects and dates available for your chart."),
    "/indian-astrology": t("免費盤列出可判定的三層大運及起訖年月。付費解讀「家族與人生敘事」，包括家庭劇本底色與實際建議。", "免费盘列出可判定的三层大运及起讫年月。付费解读「家族与人生叙事」，包括家庭剧本底色与实际建议。", "The free chart shows the start and end of each active dasha period when birth-time accuracy allows. The paid Vedic astrology reading explores recurring family patterns and offers practical steps."),
    "/yizhangjing": t("「前四世來自哪一道」依序解讀年、月、日、時四宮；「四世合看」整理反覆出現的習性。缺出生時辰時只讀前三宮。報告可存於本機，在「我的紀錄」重讀。", "「前四世来自哪一道」依序解读年、月、日、时四宫；「四世合看」整理反复出现的习性。缺出生时辰时只读前三宫。报告可存于本机，在「我的记录」重读。", "The Four Lives reading follows the year, month, day and hour palaces, then brings them together to explore recurring habits. Without a birth time, it covers the first three palaces. You can revisit the locally saved reading in My history."),
    "/numerology": t("人生角色、五項天賦、容易卡在哪裡、真正的人生課題與現實行動。", "人生角色、五项天赋、容易卡在哪里、真正的人生课题与现实行动。", "Life role, five strengths, common sticking points, core life lesson and practical action."),
  };
  return <main className="mx-auto max-w-2xl space-y-6 px-5 py-10">
    <h1 className="text-3xl">{t("命書價目", "命书价目", "Report prices")}</h1>
    <p>{t("先免費排盤。想讀完整版時，再到對應的系統頁單次付費解鎖，不自動續費。", "先免费排盘。想读完整版时，再到对应的系统页单次付费解锁，不自动续费。", "Start with a free chart. When you want the full report, unlock it on the system page with a single payment. There is no automatic renewal.")}</p>
    <nav className="flex flex-wrap gap-4 underline"><Link to="/" hash="birth-form">{t("先免費排盤", "先免费排盘", "Create a free chart")}</Link><Link to="/sample-report">{t("先看公開命書示例", "先看公开命书示例", "Read a sample report")}</Link></nav>
    <table className="w-full text-left"><thead><tr><th scope="col">{t("選擇排盤系統", "选择排盘系统", "Choose a chart system")}</th><th scope="col">{t("完整版（澳幣）", "完整版（澳元）", "Full report (AUD)")}</th></tr></thead>
      <tbody>{systems.map(row => <tr key={row[0]} className="border-b"><th scope="row" className="py-3"><Link className="underline" to={row[0]}>{row[label]}</Link><p className="mt-1 pr-4 text-sm font-normal">{contents[row[0]]}</p></th><td className="align-top whitespace-nowrap py-3">{row[4]}</td></tr>)}</tbody>
    </table>
    <p>{t("八字報告依地區幣別計價，A$39.90 的六系統套裝與 A$9.90 的連載單章為個別販售的產品。", "八字报告按地区币种定价，A$39.90 的六系统套装与 A$9.90 的连载单章为单独销售的产品。", "BaZi report prices vary by regional currency, and the A$39.90 six-system bundle and A$9.90 serial chapter are sold separately.")}</p>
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
