import { Link } from "@tanstack/react-router";
import "@/legal-pages.css";
import { displayText, useDisplayLanguage } from "@/lib/display-language";
import { LEGAL_CONTACT_EMAIL, LEGAL_OPERATOR_NAME } from "@/lib/legal-config";
import { LEGAL_DOCS, LEGAL_LAST_UPDATED, type LegalDocKey, type LegalLocale } from "@/lib/legal-content";

const NAV: ReadonlyArray<{ key: LegalDocKey; to: "/privacy" | "/terms" | "/copyright"; hant: string; hans: string; en: string }> = [
  { key: "privacy", to: "/privacy", hant: "隱私權政策", hans: "隐私权政策", en: "Privacy Policy" },
  { key: "terms", to: "/terms", hant: "服務條款", hans: "服务条款", en: "Terms of Service" },
  { key: "copyright", to: "/copyright", hant: "版權聲明", hans: "版权声明", en: "Copyright Notice" },
];


/**
 * Legal copy is approved in zh-Hant / zh-Hans / en only (see legal-content.ts).
 * Other display languages get a localized title, nav and an explicit notice
 * that the English text below is the operative version — never a silent
 * unapproved legal translation.
 */
const LOCALIZED: Partial<Record<string, { notice: string; titles: Record<LegalDocKey, string> }>> = {
  ja: { notice: "この文書の正式版は下記の英語版です。日本語の見出しは案内用です。", titles: { privacy: "プライバシーポリシー", terms: "利用規約", copyright: "著作権について" } },
  ko: { notice: "이 문서의 공식본은 아래 영어본입니다. 한국어 제목은 안내용입니다.", titles: { privacy: "개인정보 처리방침", terms: "이용약관", copyright: "저작권 안내" } },
  hi: { notice: "इस दस्तावेज़ का आधिकारिक संस्करण नीचे दिया गया अंग्रेज़ी पाठ है। हिंदी शीर्षक केवल मार्गदर्शन के लिए है।", titles: { privacy: "गोपनीयता नीति", terms: "सेवा की शर्तें", copyright: "कॉपीराइट सूचना" } },
  th: { notice: "ฉบับทางการของเอกสารนี้คือข้อความภาษาอังกฤษด้านล่าง หัวข้อภาษาไทยมีไว้เพื่อเป็นแนวทางเท่านั้น", titles: { privacy: "นโยบายความเป็นส่วนตัว", terms: "ข้อกำหนดการใช้บริการ", copyright: "ประกาศลิขสิทธิ์" } },
  id: { notice: "Versi resmi dokumen ini adalah teks bahasa Inggris di bawah. Judul bahasa Indonesia hanya sebagai panduan.", titles: { privacy: "Kebijakan Privasi", terms: "Ketentuan Layanan", copyright: "Pemberitahuan Hak Cipta" } },
  vi: { notice: "Bản chính thức của tài liệu này là văn bản tiếng Anh bên dưới. Tiêu đề tiếng Việt chỉ để tham khảo.", titles: { privacy: "Chính sách quyền riêng tư", terms: "Điều khoản dịch vụ", copyright: "Thông báo bản quyền" } },
  fil: { notice: "Ang opisyal na bersyon ng dokumentong ito ay ang tekstong Ingles sa ibaba. Gabay lamang ang pamagat sa Filipino.", titles: { privacy: "Patakaran sa Pagkapribado", terms: "Mga Tuntunin ng Serbisyo", copyright: "Paunawa sa Karapatang-ari" } },
};

export function LegalPage({ doc }: { doc: LegalDocKey }) {
  const { language } = useDisplayLanguage();
  const locale: LegalLocale = language === "zh-Hant" ? "zh-Hant" : language === "zh-Hans" ? "zh-Hans" : "en";
  const content = LEGAL_DOCS[doc][locale];
  const t = (hant: string, hans: string, en: string) => displayText(locale, hant, hans, en, en, en);
  const localized = LOCALIZED[language];

  return (
    <main className="zhaowu-updates-page zhaowu-legal-page" data-legal-page={doc}>
      <section className="zhaowu-updates-hero seal-border">
        <p className="zhaowu-updates-kicker">{content.kicker}</p>
        <h1>{localized ? localized.titles[doc] : content.title}</h1>
        {localized ? <p className="zhaowu-updates-lead" data-legal-locale-notice={language}>{localized.notice}</p> : null}
        <p className="zhaowu-updates-lead">{content.lead}</p>
        <p className="zhaowu-legal-meta">{t("最後更新", "最后更新", "Last updated")}：<time dateTime={LEGAL_LAST_UPDATED}>{LEGAL_LAST_UPDATED}</time></p>
        <ul className="zhaowu-legal-nav" aria-label={t("法律文件", "法律文件", "Legal documents")}>
          {NAV.map((item) => (
            <li key={item.key}>
              <Link to={item.to} aria-current={item.key === doc ? "page" : undefined}>{localized ? localized.titles[item.key] : t(item.hant, item.hans, item.en)}</Link>
            </li>
          ))}
        </ul>
      </section>

      {content.sections.map((section) => (
        <section className="zhaowu-updates-card" key={section.h}>
          <h2>{section.h}</h2>
          {section.p?.map((text) => <p key={text}>{text}</p>)}
          {section.ul ? <ul>{section.ul.map((item) => <li key={item}>{item}</li>)}</ul> : null}
          {section.p2?.map((text) => <p key={text}>{text}</p>)}
        </section>
      ))}

      <section className="zhaowu-updates-card" aria-labelledby="legal-contact-title">
        <h2 id="legal-contact-title">{t("聯絡我們", "联系我们", "Contact us")}</h2>
        <p>
          {t(
            "隱私請求、更正或刪除資料、版權授權與侵權通知，請聯絡：",
            "隐私请求、更正或删除资料、版权授权与侵权通知，请联系：",
            "For privacy requests, corrections or deletion, copyright permissions and infringement notices, contact:",
          )}
        </p>
        <p>
          <strong>{LEGAL_OPERATOR_NAME}</strong>
          {LEGAL_CONTACT_EMAIL ? <> · <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a></> : null}
        </p>
        {!LEGAL_CONTACT_EMAIL ? (
          <p>{t("請透過本站公布的官方社群帳號私訊我們。", "请通过本站公布的官方社群账号私信我们。", "Please message us through the official social accounts listed on this site.")}</p>
        ) : null}
      </section>

      <Link to="/" className="zhaowu-updates-back">{t("返回首頁", "返回首页", "Back to home")}</Link>
    </main>
  );
}
