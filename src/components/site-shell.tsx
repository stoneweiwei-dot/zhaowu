import { canonicalRoute, seoPath, languagePath, languageAlternates, parseLanguagePath, ogLocaleFor } from "@/lib/language-routing.js";
import { isInternalSerialPath, isNovelHost, NOVEL_ORIGIN, toPublic } from "@/lib/novel-site";
import { NovelShell } from "@/components/novel-shell";
import { FROST_PHASES, SEASONAL_AUTO_ID } from '@/lib/seasonal-skins';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { BrandSeal } from "@/components/brand-seal";
import { BrandIcon } from "@/components/brand-icon";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { signOut } from "@/lib/auth/client";
import { hydrateLocale, useI18n } from "@/lib/i18n";
import {
  displayText,
  hydrateDisplayLanguage,
  intlTagFor,
  useDisplayLanguage,
  type DisplayLanguage,
} from "@/lib/display-language";
import { SORTED_PUBLIC_CHANGELOG, publicChangeText } from "@/lib/public-changelog";
import {
  formatCumulativeVisitsLabel,
  formatCumulativeVisitsNumber,
  getPublicSiteStats,
  getDisplayedTotalVisits,
  recordVisit,
  SITE_RELEASE_FALLBACK,
  type PublicSiteStats,
} from "@/lib/site-stats";
import { toSimplifiedCustomerText } from "@/lib/report/reading-locale";
import { JourneyNavigation } from "@/components/journey-navigation";
import { SiteUtilityDock } from "@/components/site-utility-dock";
import { createPortal } from "react-dom";
import { HomeLanguageMount, LanguageSwitcher } from "@/components/language-switcher";
import { runLocalHousekeeping } from "@/lib/local-housekeeping";
import { resolveReportAccess } from "@/lib/report-access";
import { routeMetaFor, routeMetaForLanguage, ROUTE_META_PATHS } from "@/lib/route-meta";
import {
  buildSerialJsonLd,
  chapterBySlug,
  SERIAL_AUTHOR,
  SERIAL_COPYRIGHT_META,
  SERIES_PATH,
  SERIES_TITLE,
  SERIES_TITLE_EN,
  serialCopyrightNotice,
} from "@/lib/novel-vol1";
import serialCopyrightData from "@/lib/serial-copyright.json";
import { applyBrandTheme, hydrateBrandTheme, NIGHT_MODE_ENABLED, useBrandTheme } from "@/lib/brand-theme";
import { applySkin, readSkinId, hydrateSkin, refreshSharedSkin, chooseVisitorSkin, useSkin, skinById, MANUAL_THEME_FAMILIES, SEASONAL_SKINS, SYDNEY_SEASON_IDS } from "@/lib/theme-skins";
import { backgroundPublicUrl, chooseDailyBackground, listPublicBackgrounds } from "@/lib/background-assets";
import { oncePerSession, trackConversion, visitProperties } from "@/lib/observability/conversion-telemetry";
import "@/legal-pages.css";
import "@/brand-watermark.css";

const EMPTY_STATS: PublicSiteStats = {
  totalVisits: 0,
  todayVisits: 0,
  version: SITE_RELEASE_FALLBACK.version,
  updateNumber: SITE_RELEASE_FALLBACK.updateNumber,
  publishedAt: SITE_RELEASE_FALLBACK.publishedAt,
  latestSummary: SITE_RELEASE_FALLBACK.latestSummary,
};

function formatIsoDate(date: Date, timeZone = "Australia/Sydney") {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? String(date.getUTCFullYear());
  const m = parts.find((p) => p.type === "month")?.value ?? String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = parts.find((p) => p.type === "day")?.value ?? String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReleaseDate(value: string | null, _language?: DisplayLanguage) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return formatIsoDate(date, "UTC");
}

const PRIVATE_ROUTES = ["/login", "/admin", "/account", "/history", "/auth", "/gallery", "/social", "/member", "/tianji-dual", "/tianji-xinggong"];
// Only sitemap-listed routes advertise alternate language URLs.
// The set lives in src/lib/route-meta.json (shared with the static-HTML build step).
const SITEMAP_ROUTES = ROUTE_META_PATHS;

function updateMeta(selector: string, content: string) {
  const node = document.querySelector<HTMLMetaElement>(selector);
  if (node) node.content = content;
}

function upsertSerialMeta(name: string, content: string) {
  let node = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.name = name;
    document.head.appendChild(node);
  }
  node.setAttribute("data-route-meta", "serial");
  node.content = content;
}

function upsertSerialJsonLd(payload: unknown) {
  let node = document.querySelector<HTMLScriptElement>('script[type="application/ld+json"][data-serial-jsonld="true"]');
  if (!node) {
    node = document.createElement("script");
    node.type = "application/ld+json";
    node.setAttribute("data-serial-jsonld", "true");
    document.head.appendChild(node);
  }
  node.textContent = JSON.stringify(payload);
}

function upsertRouteJsonLd(payload: unknown) {
  let node = document.querySelector<HTMLScriptElement>('script[type="application/ld+json"][data-route-jsonld="true"]');
  if (!node) {
    node = document.createElement("script");
    node.type = "application/ld+json";
    node.setAttribute("data-route-jsonld", "true");
    document.head.appendChild(node);
  }
  node.textContent = JSON.stringify(payload);
}

function buildPublicRouteJsonLd(origin: string, normalizedPath: string, url: string, title: string, description: string, language: string) {
  const publisher = { "@type": "Organization", "@id": `${origin}/#organization`, name: language === "zh-Hant" || language === "zh-Hans" ? "昭梧" : "ZHAOWU", url: `${origin}/` };
  if (normalizedPath === "/") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        publisher,
        { "@type": "WebSite", name: publisher.name, url, description, inLanguage: language, publisher: { "@id": `${origin}/#organization` } },
        { "@type": "WebPage", name: title, description, url, inLanguage: language, isPartOf: { "@type": "WebSite", url: `${origin}/` } },
      ],
    };
  }
  if (normalizedPath === "/knowledge") {
    return {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      description,
      url,
      inLanguage: language,
      publisher,
    };
  }
  if (normalizedPath.startsWith("/knowledge/") || normalizedPath === "/sample-report") {
    return {
      "@context": "https://schema.org",
      "@type": normalizedPath === "/sample-report" ? ["CreativeWork", "Article"] : "Article",
      headline: title,
      name: title,
      description,
      url,
      mainEntityOfPage: url,
      inLanguage: language,
      author: publisher,
      publisher,
    };
  }
  if (normalizedPath === "/sky-events" || normalizedPath === "/serial") {
    return {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      description,
      url,
      mainEntityOfPage: url,
      inLanguage: language,
      publisher,
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url,
    inLanguage: language,
    publisher,
  };
}

function releaseSummaryForLanguage(summary: string, version: string, language: DisplayLanguage) {
  if (language === "zh-Hans") {
    return summary === SITE_RELEASE_FALLBACK.latestSummary
      ? SITE_RELEASE_FALLBACK.summary["zh-Hans"]
      : toSimplifiedCustomerText(summary);
  }
  if (language === "zh-Hant") return summary;
  if (language === "ja") return `最新の本番更新：${version} には、現在のUI・コンテンツ・安定性に関する修正が含まれています。`;
  if (language === "ko") return `최신 프로덕션 업데이트: ${version}에는 현재 UI, 콘텐츠 및 안정성 수정 사항이 포함되어 있습니다.`;
  if (language === "hi") return `नवीनतम प्रोडक्शन अपडेट: ${version} में वर्तमान इंटरफ़ेस, सामग्री और स्थिरता से जुड़े सुधार शामिल हैं।`;
  if (!/[\u3400-\u9fff]/u.test(summary)) return summary;
  return `Latest production update: ${version} includes the current interface, content and reliability fixes.`;
}


type ExtraLanguage = "th" | "id" | "vi" | "fil";

// Reusable, static translations for shared shell strings that are not CopyKey entries.
const SHELL_COPY: Record<string, Record<ExtraLanguage, string>> = {
  "Release number": {
    "th": "หมายเลขรุ่นเผยแพร่",
    "id": "Nomor versi rilis",
    "vi": "Số phiên bản phát hành",
    "fil": "Numero ng inilabas na bersyon"
  },
  "Latest update": {
    "th": "อัปเดตล่าสุด",
    "id": "Pembaruan terbaru",
    "vi": "Cập nhật mới nhất",
    "fil": "Pinakabagong update"
  },
  "Site controls": {
    "th": "เมนูเว็บไซต์",
    "id": "Pengaturan situs",
    "vi": "Điều khiển trang web",
    "fil": "Mga kontrol ng website"
  },
  "Media": {
    "th": "สื่อ",
    "id": "Media",
    "vi": "Tư liệu",
    "fil": "Media"
  },
  "Open content and media management": {
    "th": "เปิดการจัดการเนื้อหาและสื่อ",
    "id": "Buka pengelolaan konten dan media",
    "vi": "Mở phần quản lý nội dung và tư liệu",
    "fil": "Buksan ang pamamahala ng nilalaman at media"
  },
  "Switch to day mode": {
    "th": "เปลี่ยนเป็นโหมดกลางวัน",
    "id": "Ganti ke mode siang",
    "vi": "Chuyển sang chế độ ban ngày",
    "fil": "Lumipat sa day mode"
  },
  "Switch to night mode": {
    "th": "เปลี่ยนเป็นโหมดกลางคืน",
    "id": "Ganti ke mode malam",
    "vi": "Chuyển sang chế độ ban đêm",
    "fil": "Lumipat sa night mode"
  },
  "Skip to main content": {
    "th": "ข้ามไปยังเนื้อหาหลัก",
    "id": "Lewati ke konten utama",
    "vi": "Chuyển đến nội dung chính",
    "fil": "Lumaktaw sa pangunahing nilalaman"
  },
  "ZHAOWU｜Free BaZi Chart · Four Pillars · True Solar Time · Annual Luck · No Sign-up": {
    "th": "ZHAOWU｜ผังดวงปาจื้อฟรี · สี่เสา · เวลาสุริยะจริง · แนวโน้มรายปี · ไม่ต้องสมัคร",
    "id": "ZHAOWU｜Bagan BaZi gratis · Empat Pilar · Waktu Matahari Sejati · Siklus Tahunan · Tanpa Daftar",
    "vi": "ZHAOWU｜Lá số Bát Tự miễn phí · Tứ Trụ · Giờ mặt trời thực · Xu hướng năm · Không cần đăng ký",
    "fil": "ZHAOWU｜Libreng BaZi Chart · Apat na Haligi · Tunay na Oras ng Araw · Taunang Takbo · Walang Sign-up"
  },
  "Free BaZi (Four Pillars) chart with true solar time correction: five-element balance, luck cycles, annual luck and daily guidance. No sign-up needed.": {
    "th": "ผูกดวงปาจื้อ (สี่เสา) ฟรี พร้อมปรับเวลาสุริยะจริง อ่านสมดุลธาตุทั้งห้า รอบจังหวะชีวิต แนวโน้มรายปี และคำแนะนำประจำวัน ไม่ต้องสมัครสมาชิก",
    "id": "Bagan BaZi (Empat Pilar) gratis dengan penyesuaian waktu matahari sejati. Pelajari hubungan lima unsur, siklus sepuluh tahunan, pengaruh tahunan, dan panduan harian tanpa mendaftar.",
    "vi": "Lập lá số Bát Tự (Tứ Trụ) miễn phí có hiệu chỉnh giờ mặt trời thực: tìm hiểu ngũ hành, chu kỳ vận hạn, xu hướng từng năm và gợi ý hằng ngày. Không cần đăng ký.",
    "fil": "Libreng BaZi (Apat na Haligi) chart na may pagwawasto ng tunay na oras ng araw. Tingnan ang ugnayan ng limang elemento, mga siklo ng buhay, taunang impluwensiya at pang-araw-araw na gabay. Walang kailangang account."
  },
  "Day": {
    "th": "กลางวัน",
    "id": "Siang",
    "vi": "Ngày",
    "fil": "Araw"
  },
  "Night": {
    "th": "กลางคืน",
    "id": "Malam",
    "vi": "Đêm",
    "fil": "Gabi"
  },
  "Admin": {
    "th": "ผู้ดูแล",
    "id": "Admin",
    "vi": "Quản trị",
    "fil": "Admin"
  },
  "Owner sign-in": {
    "th": "เข้าสู่ระบบเจ้าของเว็บไซต์",
    "id": "Masuk sebagai pemilik situs",
    "vi": "Đăng nhập dành cho chủ trang",
    "fil": "Sign-in para sa may-ari"
  },
  "Why ZHAOWU exists": {
    "th": "เหตุผลที่สร้าง ZHAOWU",
    "id": "Mengapa ZHAOWU dibuat",
    "vi": "Vì sao có ZHAOWU",
    "fil": "Bakit ginawa ang ZHAOWU"
  },
  "Destiny reading is not fate — it is a way to understand yourself. Timing is not an answer — it is the ability to see the moment. What truly changes a life is each clear, conscious choice.": {
    "th": "การอ่านดวงชะตาไม่ใช่การยอมรับโชคชะตา แต่เป็นวิธีเข้าใจตัวเอง จังหวะเวลาไม่ใช่คำตอบ แต่ช่วยให้มองเห็นโอกาส สิ่งที่เปลี่ยนชีวิตจริงคือการตัดสินใจอย่างชัดเจนและมีสติในแต่ละครั้ง",
    "id": "Membaca takdir bukan berarti menyerah pada nasib, melainkan cara memahami diri. Waktu yang tepat bukanlah jawaban, tetapi membantu melihat kesempatan. Yang benar-benar mengubah hidup adalah pilihan yang sadar dan dipikirkan matang.",
    "vi": "Luận mệnh không phải là phó mặc cho số phận, mà là cách hiểu chính mình. Thời điểm không tự đưa ra câu trả lời, nhưng giúp nhận ra cơ hội. Điều thực sự thay đổi cuộc sống là từng lựa chọn sáng suốt và có ý thức.",
    "fil": "Ang pag-aaral ng kapalaran ay hindi pagsuko sa tadhana, kundi paraan upang maunawaan ang sarili. Ang tamang panahon ay hindi awtomatikong sagot; tumutulong ito na makita ang pagkakataon. Ang malinaw at pinag-isipang mga pagpili mo ang tunay na nakapagbabago sa buhay."
  },
  "So charting and the quick reading are free with no sign-up, and reports are stored encrypted in this browser on this device. A full report is a one-time purchase with no subscription. ZHAOWU offers traditional symbolism for reflection — not a medical diagnosis — and the decision stays yours.": {
    "th": "จึงเปิดให้ผูกดวงและอ่านสรุปฟรีโดยไม่ต้องสมัคร รายงานจัดเก็บแบบเข้ารหัสในเบราว์เซอร์ของอุปกรณ์นี้ รายงานฉบับเต็มจ่ายครั้งเดียว ไม่มีสมาชิกแบบต่ออายุ ZHAOWU นำเสนอสัญลักษณ์ตามวัฒนธรรมเพื่อใช้ไตร่ตรอง ไม่ใช่การวินิจฉัยทางการแพทย์ และคุณยังเป็นผู้ตัดสินใจเอง",
    "id": "Karena itu, pembuatan bagan dan bacaan singkat gratis tanpa pendaftaran. Laporan disimpan terenkripsi di browser perangkat ini. Laporan lengkap dibeli sekali tanpa langganan. ZHAOWU memberi penafsiran simbolik tradisional untuk refleksi, bukan diagnosis medis. Keputusan tetap di tangan Anda.",
    "vi": "Vì vậy, lập lá số và đọc nhanh đều miễn phí, không cần đăng ký. Báo cáo được lưu mã hóa trong trình duyệt trên thiết bị này. Báo cáo đầy đủ chỉ trả phí một lần, không có thuê bao. ZHAOWU cung cấp ý nghĩa biểu tượng truyền thống để tham khảo, không phải chẩn đoán y khoa; quyết định vẫn thuộc về bạn.",
    "fil": "Kaya libre ang paggawa ng chart at maikling pagbasa nang walang sign-up. Naka-encrypt ang mga ulat at nakaimbak sa browser ng device na ito. Isang beses lang babayaran ang buong ulat, walang subscription. Ang tradisyonal na simbolismo ng ZHAOWU ay para sa pagninilay, hindi medikal na diagnosis. Ikaw pa rin ang magpapasya."
  },
  "Four classical sources · Our reading method": {
    "th": "สี่คัมภีร์โบราณ · วิธีวิเคราะห์ของเรา",
    "id": "Empat sumber klasik · Metode penafsiran kami",
    "vi": "Bốn nguồn kinh điển · Phương pháp luận giải",
    "fil": "Apat na klasikong sanggunian · Paraan ng pagsusuri"
  },
  "Legal": {
    "th": "ข้อมูลทางกฎหมาย",
    "id": "Informasi hukum",
    "vi": "Thông tin pháp lý",
    "fil": "Impormasyong legal"
  },
  "Privacy": {
    "th": "นโยบายความเป็นส่วนตัว",
    "id": "Privasi",
    "vi": "Quyền riêng tư",
    "fil": "Privacy"
  },
  "Terms": {
    "th": "ข้อกำหนดการใช้บริการ",
    "id": "Ketentuan layanan",
    "vi": "Điều khoản sử dụng",
    "fil": "Mga tuntunin"
  },
  "Copyright": {
    "th": "ลิขสิทธิ์",
    "id": "Hak cipta",
    "vi": "Bản quyền",
    "fil": "Karapatang-ari"
  },
  "Sign in / Sign up": {
    "th": "เข้าสู่ระบบ / สมัครสมาชิก",
    "id": "Masuk / Daftar",
    "vi": "Đăng nhập / Đăng ký",
    "fil": "Mag-sign in / Gumawa ng account"
  },
  "My reports": {
    "th": "รายงานของฉัน",
    "id": "Laporan saya",
    "vi": "Báo cáo của tôi",
    "fil": "Aking mga ulat"
  },
  "No registration required. Reports are stored in this browser on this device.": {
    "th": "ไม่ต้องสมัครสมาชิก รายงานจะเก็บไว้ในเบราว์เซอร์ของอุปกรณ์นี้",
    "id": "Tidak perlu mendaftar. Laporan tersimpan di browser pada perangkat ini.",
    "vi": "Không cần đăng ký. Báo cáo được lưu trong trình duyệt trên thiết bị này.",
    "fil": "Hindi kailangang magparehistro. Nakaimbak ang mga ulat sa browser ng device na ito."
  }
};

function displayShellText(...args: Parameters<typeof displayText>): string {
  const [language, , , english] = args;
  if (language === "th" || language === "id" || language === "vi" || language === "fil") {
    const localized = SHELL_COPY[english]?.[language];
    if (localized) return localized;
  }
  return displayText(...args);
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { t, locale } = useI18n();
  useEffect(() => {
    if (oncePerSession("visit")) {
      trackConversion("zhaowu_visit", visitProperties(new URL(window.location.href), document.referrer, locale));
    }
  }, [locale]);
  const { language, setLanguage } = useDisplayLanguage();
  const { user, isPending } = useCurrentUserState();
  const { night } = useBrandTheme();
  const { id: activeSkin, publishedDefault, visitorSkins, policyReady } = useSkin();
  const customThemeLabel = displayShellText(language, "自訂主題", "自定义主题", "Custom theme", "テーマ選択", "테마 선택", "थीम चुनें");
  const themeText = (hant: string, hans: string, en: string) => displayShellText(language, hant, hans, en, en, en);
  const visitorOptions = new Set(visitorSkins);
  const visitorThemeOption = (id: string) => {
    if (!visitorOptions.has(id)) return null;
    const skin = id === SEASONAL_AUTO_ID ? null : skinById(id);
    const label = id === SEASONAL_AUTO_ID
      ? displayShellText(language, "七十二候・自動", "七十二候・自动", "Automatic pentads", "七十二候", "칠십이후", "मौसमी")
      : skin ? themeText(skin.zh, skin.hans, skin.en)
        : displayShellText(language, "素紙", "素纸", "Plain paper", "和紙", "한지", "सादा काग़ज़");
    return <option key={id} value={id}>{label}</option>;
  };
  const visitorThemeGroups = [
    { id: "sydney", zh: "悉尼四季", hans: "悉尼四季", en: "Sydney seasons", skins: SYDNEY_SEASON_IDS },
    { id: "solar", zh: "二十四節氣", hans: "二十四节气", en: "24 solar terms", skins: SEASONAL_SKINS.map(skin => skin.id) },
    ...MANUAL_THEME_FAMILIES,
  ];
  const pathname = useRouterState({ select: (s) => s.location.pathname.replace(/\/+$/, "") || "/" });
  const isHome = pathname === "/";
  const isSerial = isInternalSerialPath(pathname);
  const onNovelHost = typeof window !== "undefined" && isNovelHost(window.location.hostname);
  const isSerialVol1 = parseLanguagePath(pathname).rest === SERIES_PATH;
  const isWutongStudy = pathname === "/wutong-study";
  const isLogin = pathname === "/login" || pathname === "/auth/callback";
  const isOwnerWorkspace = Boolean(user?.isOwner && (pathname === "/account" || pathname === "/gallery" || pathname === "/social"));
  const [stats, setStats] = useState<PublicSiteStats>(EMPTY_STATS);
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [deployedDate, setDeployedDate] = useState<string>(() => SORTED_PUBLIC_CHANGELOG[0]?.date ?? "");
  const didLoadSiteStatsRef = useRef(false);
  const [wallpaperUrl, setWallpaperUrl] = useState("");

  useEffect(() => {
    if (isLogin || isSerial) {
      setWallpaperUrl("");
      return;
    }
    let alive = true;
    const refreshWallpaper = async () => {
      try {
        const assets = await listPublicBackgrounds();
        if (!alive) return;
        const selected = chooseDailyBackground(assets);
        if (!selected) {
          setWallpaperUrl("");
          return;
        }
        const cdn = String(selected.cdn_url ?? "").trim();
        setWallpaperUrl(cdn.startsWith("https://") ? cdn : backgroundPublicUrl(selected.storage_path));
      } catch {
        if (alive) setWallpaperUrl("");
      }
    };
    void refreshWallpaper();
    const onBackgroundChange = () => { void refreshWallpaper(); };
    window.addEventListener("zhaowu-background-change", onBackgroundChange);
    return () => {
      alive = false;
      window.removeEventListener("zhaowu-background-change", onBackgroundChange);
    };
  }, [isLogin, isSerial]);

  // One-time BaZi checkout return. Stripe redirects to the canonical homepage;
  // restore the original local report and verify the paid entitlement server-side.
  useEffect(() => {
    if (pathname !== "/") return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id") || "";
    if (params.get("checkout") !== "success" || !/^cs_live_[A-Za-z0-9]{10,200}$/.test(sessionId)) return;
    // Preserve a non-secret UI flag before async verification and URL cleanup.
    try { sessionStorage.setItem("zhaowu.checkout-success-visible.v1", "1"); } catch { /* UI confirmation is best effort */ }
    let reportId = "";
    try {
      reportId = localStorage.getItem("zhaowu.pending-bazi-report.v1") || "";
      localStorage.removeItem("zhaowu.pending-bazi-report.v1");
      localStorage.removeItem("zhaowu.pending-bazi-return.v1");
    } catch { reportId = ""; }
    void resolveReportAccess("bazi").catch(() => undefined).finally(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("checkout");
      url.searchParams.delete("session_id");
      if (/^[0-9a-f-]{36}$/i.test(reportId)) {
        url.searchParams.set("report", reportId);
        url.hash = "report";
        window.location.replace(url.toString());
        return;
      }
      url.hash = "bazi";
      window.history.replaceState(null, "", url.toString());
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
  }, [pathname]);

  const shellStyle = wallpaperUrl
    ? ({ ["--zhaowu-shell-wallpaper" as string]: `url(${JSON.stringify(wallpaperUrl)})` } as CSSProperties)
    : undefined;

  useEffect(() => {
    hydrateLocale();
    hydrateDisplayLanguage();
    if (isSerial) return;
    hydrateBrandTheme();
    hydrateSkin();
    // Other visitor tabs/devices pick up the owner's published theme on focus
    // and while visible, without page reload or per-change deployments.
    const refreshTheme = () => {
      if (document.visibilityState !== "visible") return;
      const selected = readSkinId();
      if (selected === 'solar-auto' || selected === 'solar-frost-descent') applySkin(selected);
      void refreshSharedSkin();
    };
    window.addEventListener("focus", refreshTheme);
    window.addEventListener("pageshow", refreshTheme);
    document.addEventListener("visibilitychange", refreshTheme);
    const sharedSkinTimer = window.setInterval(refreshTheme, 60_000);
    const seasonalTimers = FROST_PHASES.map(phase => Date.parse(phase.start) - Date.now())
      .filter(delay => delay > 0 && delay < 2_147_483_647)
      .map(delay => window.setTimeout(refreshTheme, delay));
    runLocalHousekeeping();
    return () => {
      window.clearInterval(sharedSkinTimer);
      seasonalTimers.forEach(timer => window.clearTimeout(timer));
      window.removeEventListener("focus", refreshTheme);
      window.removeEventListener("pageshow", refreshTheme);
      document.removeEventListener("visibilitychange", refreshTheme);
    };
  }, [isSerial]);

  useEffect(() => {
    if (isLogin || isSerial || didLoadSiteStatsRef.current) return;
    didLoadSiteStatsRef.current = true;
    let alive = true;
    void fetch("/release.json", { cache: "no-cache" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { builtAt?: string } | null) => {
        if (!alive || !data?.builtAt) return;
        const parsed = new Date(data.builtAt);
        if (Number.isFinite(parsed.getTime())) {
          setDeployedDate(formatIsoDate(parsed));
        }
      })
      .catch(() => undefined);
    void recordVisit().catch(() => undefined).finally(() => {
      void getPublicSiteStats().then((value) => { if (alive) { setStats(value); setStatsLoaded(true); } }).catch(() => undefined);
    });
    return () => { alive = false; };
  }, [isLogin, isSerial]);

  const latestUpdateDate = formatReleaseDate(SORTED_PUBLIC_CHANGELOG[0]?.date ?? null, language);
  const releaseSummary = SORTED_PUBLIC_CHANGELOG[0] ? publicChangeText(SORTED_PUBLIC_CHANGELOG[0], language).summary : releaseSummaryForLanguage(stats.latestSummary, stats.version, language);
  const numberLocale = intlTagFor(language);
  // Public language picker keeps the three fully maintained languages.
  const languageOptions = [
    { value: "zh-Hant" as const, label: "繁體", aria: "繁體中文" },
    { value: "zh-Hans" as const, label: "简体", aria: "简体中文" },
    { value: "en" as const, label: "English", aria: "English" },
  ];

  const versionLabel = displayShellText(language, "正式版本", "正式版本", "Release", "正式版", "정식 버전", "रिलीज़");
  // Owner 2026-10-01 / 2026-11-11: cumulative visit counts must always be visible in the footer as legacy base + new DB count.
  const displayedTotal = getDisplayedTotalVisits(stats.totalVisits);
  const cumulativeVisitsNumber = formatCumulativeVisitsNumber(displayedTotal, language);
  const displayedVisitsNumber = statsLoaded ? cumulativeVisitsNumber : "—";
  const todayDate = formatIsoDate(new Date());
  const cumulativeVisitsLabel = formatCumulativeVisitsLabel(language);
  const latestLabel = displayShellText(language, "最新更新", "最新更新", "Latest update", "最新更新", "최신 업데이트", "नवीनतम अपडेट");
  const siteControlsLabel = displayShellText(language, "網站控制", "网站控制", "Site controls", "サイト操作", "사이트 메뉴", "साइट नियंत्रण");
  const galleryLabel = displayShellText(language, "素材管理", "素材管理", "Media", "素材管理", "미디어", "मीडिया");
  const openGalleryLabel = displayShellText(language, "打開內容與素材管理", "打开内容与素材管理", "Open content and media management", "コンテンツ管理を開く", "콘텐츠 관리를 열기", "कंटेंट प्रबंधन खोलें");
  const dayModeLabel = displayShellText(language, "切換日間模式", "切换日间模式", "Switch to day mode", "昼モードに切り替える", "주간 모드로 전환", "दिन मोड पर जाएँ");
  const nightModeLabel = displayShellText(language, "切換夜間模式", "切换夜间模式", "Switch to night mode", "夜モードに切り替える", "야간 모드로 전환", "रात मोड पर जाएँ");
  const [languageMount, setLanguageMount] = useState<HTMLDivElement | null>(null);
  const languageVisualLabel = t("language");
  const languagePicker = <LanguageSwitcher value={language} options={languageOptions} label={languageVisualLabel} onChange={setLanguage} />;
  const skipLabel = displayShellText(language, "跳到主要內容", "跳到主要内容", "Skip to main content", "本文へ移動", "본문으로 이동", "मुख्य सामग्री पर जाएँ");

  useEffect(() => {
    // Public routes use the same ten-language metadata as the static build.
    // Client-only routes also have page-specific metadata.
    const normalized = canonicalRoute(pathname);
    const currentPath = typeof window !== "undefined" ? window.location.pathname : pathname;
    const urlLanguage = parseLanguagePath(currentPath).language;

    if (isSerial) {
      const chapterSlug = normalized.startsWith("/serial/vol1/") ? normalized.slice("/serial/vol1/".length) : "";
      const chapterMeta = chapterSlug ? chapterBySlug(chapterSlug) : null;
      const isEn = language === "en";
      const isHans = language === "zh-Hans";
      let title: string;
      let description: string;
      if (chapterMeta) {
        title = isEn
          ? `${chapterMeta.titleEn} | The Ninefold Empyrean · Volume 1`
          : `${chapterMeta.title}｜${SERIES_TITLE}`;
        description = isEn
          ? `Read ${chapterMeta.titleEn} from The Ninefold Empyrean: A Chronicle of Maya's End (Volume 1).`
          : isHans
          ? `阅读《九天破妄记》·卷一 ${chapterMeta.title}。前三章免费试读。`
          : `閱讀《九天破妄記》·卷一 ${chapterMeta.title}。前三章免費試讀。`;
      } else if (normalized === SERIES_PATH) {
        title = isEn
          ? `${SERIES_TITLE_EN} | Chapters`
          : isHans
          ? "《九天破妄记》·卷一｜章节目录"
          : `${SERIES_TITLE}｜章節目錄`;
        description = isEn
          ? "Volume 1 chapters of The Ninefold Empyrean: A Chronicle of Maya's End. Chapters 1–3 free to read."
          : isHans
          ? "《九天破妄记》·卷一章节目录，前三章免费试读。"
          : "《九天破妄記》·卷一章節目錄，前三章免費試讀。";
      } else {
        title = isEn
          ? "The Ninefold Empyrean: A Chronicle of Maya's End | Original Serial Fiction"
          : isHans
          ? "九天破妄记｜昭梧・S 原创长篇仙侠连载"
          : "九天破妄記｜昭梧・S 原創長篇仙俠連載";
        description = isEn
          ? "Read The Ninefold Empyrean: A Chronicle of Maya's End, an original serial by S (ZHAOWU). Chapters 1–3 free."
          : isHans
          ? "昭梧・S 原创长篇连载《九天破妄记》，前三章免费试读，随时接续阅读进度。"
          : "昭梧・S 原創長篇連載《九天破妄記》，前三章免費試讀，隨時接續閱讀進度。";
      }
      document.title = title;
      updateMeta('meta[name="description"]', description);
      updateMeta('meta[property="og:title"]', title);
      updateMeta('meta[property="og:description"]', description);
      updateMeta('meta[property="og:site_name"]', "九天破妄記 · The Ninefold Empyrean");
      updateMeta('meta[name="twitter:title"]', title);
      updateMeta('meta[name="twitter:description"]', description);
      updateMeta('meta[property="og:locale"]', ogLocaleFor(language));
      const serialOrigin = onNovelHost ? NOVEL_ORIGIN : "https://zhao-wu.com";
      const serialUrl = serialOrigin + (onNovelHost ? toPublic(languagePath(normalized, urlLanguage)) : seoPath(languagePath(normalized, urlLanguage)));
      upsertSerialMeta("author", SERIAL_AUTHOR);
      upsertSerialMeta("copyright", SERIAL_COPYRIGHT_META);
      upsertSerialJsonLd(buildSerialJsonLd(serialOrigin, serialUrl, title, description, language));
      document.querySelectorAll('script[data-route-jsonld="true"]').forEach((node) => node.remove());
      return;
    }

    const routeMeta = routeMetaFor(pathname);
    const routeEntry = routeMeta
      ? routeMetaForLanguage(routeMeta, language)
      : null;
    const title = routeEntry?.title ?? displayShellText(
      language,
      "昭梧｜八字排盤・子平八字・真太陽時・流年運勢｜免登入免費",
      "昭梧｜八字排盘・子平八字・真太阳时・流年运势｜免登录免费",
      "ZHAOWU｜Free BaZi Chart · Four Pillars · True Solar Time · Annual Luck · No Sign-up",
      "ZHAOWU｜出生情報から読むパーソナル命書",
      "ZHAOWU｜출생 정보로 읽는 개인 명서",
      "ZHAOWU｜जन्म विवरण से व्यक्तिगत Destiny Book",
    );
    const description = routeEntry?.description ?? displayShellText(
      language,
      "免登入免費八字排盤：依子平八字與真太陽時校正，整理五行旺衰、大運與流年運勢、今日提示。",
      "免登录免费八字排盘：依子平八字与真太阳时校正，整理五行旺衰、大运与流年运势、今日提示。",
      "Free BaZi (Four Pillars) chart with true solar time correction: five-element balance, luck cycles, annual luck and daily guidance. No sign-up needed.",
      "四柱推命を中心に、命盤・人生の流れ・今日の指針を整理するパーソナル命書。",
      "사주를 중심으로 명식, 삶의 흐름, 오늘의 안내를 정리하는 개인 명서.",
      "BaZi आधारित व्यक्तिगत Destiny Book, जिसमें जन्म-चार्ट, जीवन-लय और दैनिक मार्गदर्शन शामिल है।",
    );

    document.title = title;
    updateMeta('meta[name="description"]', description);
    updateMeta('meta[property="og:title"]', title);
    updateMeta('meta[property="og:description"]', description);
    updateMeta('meta[property="og:site_name"]', "昭梧");
    updateMeta('meta[name="twitter:title"]', title);
    updateMeta('meta[name="twitter:description"]', description);
    updateMeta(
      'meta[property="og:locale"]',
      ogLocaleFor(language),
    );
    const origin = "https://zhao-wu.com";
    const isPrivate = PRIVATE_ROUTES.some((route) => normalized === route || normalized.startsWith(`${route}/`));
    const pageUrl = origin + seoPath(languagePath(routeMetaFor(normalized) ? normalized : "/", urlLanguage));
    document.querySelectorAll('meta[data-route-meta="serial"], script[data-serial-jsonld="true"]').forEach((node) => node.remove());
    if (!isPrivate && SITEMAP_ROUTES.includes(normalized) && !(normalized === "/" && urlLanguage === "zh-Hant")) {
      upsertRouteJsonLd(buildPublicRouteJsonLd(origin, normalized, pageUrl, title, description, language));
    } else {
      document.querySelectorAll('script[data-route-jsonld="true"]').forEach((node) => node.remove());
    }
  }, [isSerial, isSerialVol1, language, pathname, onNovelHost]);

  // Known routes self-canonicalise; only sitemap routes advertise language alternates.
  useEffect(() => {
    const normalized = canonicalRoute(pathname);
    const currentPath = typeof window !== "undefined" ? window.location.pathname : pathname;
    const urlLanguage = parseLanguagePath(currentPath).language;
    document.querySelectorAll('link[hreflang]').forEach(node => node.remove());

    if (isSerial) {
      const serialOrigin = onNovelHost ? NOVEL_ORIGIN : "https://zhao-wu.com";
      const canonicalUrl = serialOrigin + (onNovelHost ? toPublic(languagePath(normalized, urlLanguage)) : seoPath(languagePath(normalized, urlLanguage)));
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonical) canonical.href = canonicalUrl;
      updateMeta('meta[property="og:url"]', canonicalUrl);
      updateMeta('meta[name="robots"]', "index,follow");
      if (!onNovelHost) {
        for (const alternate of languageAlternates(normalized, serialOrigin)) {
          const link = document.createElement("link");
          link.rel = "alternate";
          link.hreflang = alternate.language;
          link.href = alternate.href;
          document.head.appendChild(link);
        }
        return;
      }
      const zhHref = NOVEL_ORIGIN + toPublic(normalized);
      const enHref = NOVEL_ORIGIN + toPublic(languagePath(normalized, "en"));
      for (const [hreflang, href] of [["zh-Hant", zhHref], ["en", enHref], ["x-default", zhHref]] as const) {
        const link = document.createElement("link");
        link.rel = "alternate";
        link.hreflang = hreflang;
        link.href = href;
        document.head.appendChild(link);
      }
      return;
    }

    const origin = "https://zhao-wu.com";
    const isPrivate = PRIVATE_ROUTES.some((route) => normalized === route || normalized.startsWith(`${route}/`));
    // Canonical follows the URL language, not the display-language picker, so "/" never advertises "/en/".
    const canonicalUrl = origin + seoPath(languagePath(routeMetaFor(normalized) ? normalized : "/", urlLanguage));
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = canonicalUrl;
    updateMeta('meta[property="og:url"]', canonicalUrl);
    updateMeta('meta[name="robots"]', isPrivate ? "noindex,nofollow" : "index,follow");
    if (!isPrivate && SITEMAP_ROUTES.includes(normalized)) {
      for (const alternate of languageAlternates(normalized, origin)) {
        const link = document.createElement("link");
        link.rel = "alternate";
        link.hreflang = alternate.language;
        link.href = alternate.href;
        document.head.appendChild(link);
      }
    }
  }, [isSerial, pathname, language, onNovelHost]);

  if (isSerial) {
    return <NovelShell>{children}</NovelShell>;
  }

  return (
    <div data-owner-view={user?.isOwner ? "true" : undefined} style={shellStyle} className={`relative min-h-dvh bg-transparent text-ink ${!isLogin ? "zhaowu-home-sheet-shell" : ""} ${isHome ? "zhaowu-route-home" : ""} ${isLogin ? "zhaowu-login-shell overflow-auto" : "overflow-x-hidden"}`}>
      <a className="zhaowu-skip-link" href="#zhaowu-main-content">{skipLabel}</a>
      {!isLogin ? (
        <header className={`zhaowu-site-header sticky top-0 z-30${isHome ? " is-home-compact" : ""}`}>
          <div className="zhaowu-header-shell mx-auto max-w-5xl px-3 py-2 sm:px-4">
            {!isHome ? (
              <div className="zhaowu-header-primary">
                <Link to="/" className="zhaowu-brand-link text-ink" aria-label={`${t("brand")} ${t("tagline")}`}>
                <BrandSeal decorative />
                <span className="zhaowu-brand-copy">
                  <span className="zhaowu-brand-name font-display">{t("brand")}</span>
                  <span className="zhaowu-brand-tagline">{t("tagline")}</span>
                </span>
              </Link>

              <div className="zhaowu-header-account-actions">
                {user?.isOwner && pathname !== "/account" ? <a href="/account?view=images" className="zhaowu-header-utility zhaowu-header-gallery" aria-label={openGalleryLabel}>{galleryLabel}</a> : null}
                {isPending ? <span className="zhaowu-header-pending" /> : user?.isOwner ? <>
                  {pathname !== "/account" ? <Link to="/account" className="zhaowu-header-utility"><BrandIcon name="account" />{t("navAdmin")}</Link> : null}
                  <button type="button" onClick={() => void signOut()} className="zhaowu-header-utility zhaowu-header-signout">{t("logout")}</button>
                </> : null}
              </div>
              </div>
            ) : null}

            <nav className={`zhaowu-header-nav${isHome ? " is-home-entry-row" : ""}`} aria-label={siteControlsLabel}>
              {isHome && languageMount ? createPortal(languagePicker, languageMount) : languagePicker}
              {!user?.isOwner && !isHome ? <a href="/login/" className="zhaowu-header-owner-login" style={{marginLeft:"auto"}}>{language === "en" ? "Owner sign-in" : "站主登入"}</a> : null}

              {NIGHT_MODE_ENABLED ? <div className="zhaowu-header-mode-toggle" role="group" aria-label={language === "en" ? "Appearance" : "日夜模式"}>
                <button type="button" onClick={() => applyBrandTheme("day")} aria-pressed={!night} aria-label={dayModeLabel} data-active={!night ? "true" : "false"}>{displayShellText(language, "日", "日", "Day", "日", "낮", "दिन")}</button>
                <button type="button" onClick={() => applyBrandTheme("night")} aria-pressed={night} aria-label={nightModeLabel} data-active={night ? "true" : "false"}>{displayShellText(language, "夜", "夜", "Night", "夜", "밤", "रात")}</button>
              </div> : null}
            </nav>
          </div>
        </header>
      ) : null}

      {!isLogin ? <JourneyNavigation showHelp={!isOwnerWorkspace} /> : null}
      <div
        id="zhaowu-main-content"
        key={pathname}
        tabIndex={-1}
        className={`zhaowu-route-fade ${isLogin ? "relative z-10 min-h-dvh" : `zhaowu-app-frame relative z-10 mx-auto max-w-5xl px-4 pb-14 pt-4 sm:pt-8 ${isHome ? "zhaowu-home-app-frame" : ""}`}`}
      ><HomeLanguageMount.Provider value={setLanguageMount}>{children}</HomeLanguageMount.Provider></div>

      {!isOwnerWorkspace ? <SiteUtilityDock /> : null}

      {!isLogin && !isOwnerWorkspace ? <footer className="zhaowu-site-footer zhaowu-site-footer--minimal relative z-10 mx-auto max-w-5xl px-4 pb-8 pt-2 text-center">
        {policyReady && visitorOptions.size > 0 ? (
          <div className="mx-auto mb-4 flex max-w-md flex-wrap items-center justify-center gap-2 border-y border-line py-2.5 text-sm text-ink" data-visitor-theme-picker>
            <label htmlFor="zw-footer-visitor-theme" className="text-xs font-medium tracking-wider">{customThemeLabel}</label>
            <select
              id="zw-footer-visitor-theme"
              className="min-h-11 max-w-full rounded-md border border-line px-3 py-1.5 text-sm"
              aria-label={displayShellText(language, "主題", "主题", "Theme", "テーマ", "테마", "थीम")}
              value={visitorOptions.has(activeSkin) ? activeSkin : ""}
              onChange={event => chooseVisitorSkin(event.target.value)}
            >
              <option value="">{displayShellText(language, "全站預設", "全站默认", "Site default", "サイト既定", "기본 테마", "डिफ़ॉल्ट")}</option>
              {visitorThemeOption("none")}
              {visitorThemeOption(SEASONAL_AUTO_ID)}
              {visitorThemeGroups.filter(group => group.skins.some(id => visitorOptions.has(id))).map(group => (
                <optgroup key={group.id} label={themeText(group.zh, group.hans, group.en)}>
                  {group.skins.map(visitorThemeOption)}
                </optgroup>
              ))}
            </select>
          </div>
        ) : null}
        <div className="zhaowu-footer-top-links" data-footer-status-strip>
          {!isWutongStudy ? (
            <Link to="/updates" className="zhaowu-latest-update-link" data-latest-change-report aria-label={`${latestLabel}：${releaseSummary}`}>
              <span>{latestLabel}{latestUpdateDate ? ` · ${latestUpdateDate}` : ""}</span><span aria-hidden="true">›</span>
            </Link>
          ) : null}
          <a href="/feed.xml" className="zhaowu-latest-update-link" data-rss-link>
            <span>{displayShellText(language, "訂閱 RSS", "订阅 RSS", "Subscribe RSS", "RSS 購読", "RSS 구독", "RSS")}</span>
          </a>
          {user?.isOwner ? (
            <Link to="/account" className="zhaowu-home-login-inline" data-owner-console-entry aria-label={t("navAdmin")}>
              <BrandIcon name="account" />
              <span>{displayShellText(language, "後台管理", "后台管理", "Admin", "管理", "관리", "कंसोल")}</span>
            </Link>
          ) : null}
        </div>
        {!isOwnerWorkspace && deployedDate ? (
          <div data-footer-release-status className="mx-auto mb-2 flex max-w-full flex-wrap justify-center gap-x-3 gap-y-1 px-2 text-center text-xs leading-relaxed text-ink-mute">
            <span data-site-release-version className="min-w-0 max-w-full break-words">{versionLabel} · {deployedDate}</span>
          </div>
        ) : null}
        <p
          className="zhaowu-site-views"
          data-site-views
          aria-label={`${cumulativeVisitsLabel} ${displayedVisitsNumber}`}
        >
          <span className="zhaowu-site-views__total">
            <strong className="zhaowu-site-views__number" data-site-views-number>{displayedVisitsNumber}</strong>
            <span className="zhaowu-site-views__label" data-site-views-label>{cumulativeVisitsLabel}</span>
            <span className="zhaowu-site-views__date">{todayDate}</span>
          </span>
        </p>
        {isHome ? (
          <details className="zhaowu-why" data-why-zhaowu>
            <summary>{displayShellText(language, "為何做昭梧", "为何做昭梧", "Why ZHAOWU exists", "昭梧をつくる理由", "昭梧를 만든 이유")}</summary>
            <div className="zhaowu-why__body">
              <p>{displayShellText(
                language,
                "命理不是宿命，而是理解自己的方法；運勢不是答案，而是看見時機的能力。真正改變人生的，始終是每一次清醒而有意識的選擇。",
                "命理不是宿命，而是理解自己的方法；运势不是答案，而是看见时机的能力。真正改变人生的，始终是每一次清醒而有意识的选择。",
                "Destiny reading is not fate — it is a way to understand yourself. Timing is not an answer — it is the ability to see the moment. What truly changes a life is each clear, conscious choice.",
                "命理は宿命ではなく、自分を理解するための方法。運勢は答えではなく、時機を見る力。人生を本当に変えるのは、いつも、澄んだ意識で行う一つひとつの選択です。",
                "명리는 숙명이 아니라 자신을 이해하는 방법이고, 운세는 답이 아니라 때를 보는 힘입니다. 삶을 정말로 바꾸는 것은 언제나 깨어 있는 의식으로 하는 매번의 선택입니다.",
              )}</p>
              <p>{displayShellText(
                language,
                "所以排盤與快速讀免費、免登入，報告加密保存在這台裝置的瀏覽器；完整報告為單次付費，不自動續費。昭梧只提供傳統象義的參考，不作醫療診斷，決定仍由你自己做。",
                "所以排盘与快速读免费、免登录，报告加密保存在这台设备的浏览器；完整报告为单次付费，不自动续费。昭梧只提供传统象义的参考，不作医疗诊断，决定仍由你自己做。",
                "So charting and the quick reading are free with no sign-up, and reports are stored encrypted in this browser on this device. A full report is a one-time purchase with no subscription. ZHAOWU offers traditional symbolism for reflection — not a medical diagnosis — and the decision stays yours.",
                "そのため、命盤とクイックリーディングは無料・登録不要で、レポートはこの端末のブラウザに暗号化して保存されます。完全版レポートは一回払いで、自動更新はありません。昭梧が示すのは伝統的な象意の参考であり、医療診断ではありません。決めるのは、あなた自身です。",
                "그래서 명반과 빠른 해석은 무료이며 가입이 필요 없고, 보고서는 이 기기의 브라우저에 암호화되어 저장됩니다. 전체 보고서는 1회 결제이며 자동 갱신되지 않습니다. 昭梧는 전통 상징에 기반한 참고 자료일 뿐 의료 진단이 아니며, 결정은 언제나 당신의 몫입니다.",
              )}</p>
              <p><Link to="/knowledge" hash="zhaowu-four-classics" className="inline-flex min-h-11 items-center underline underline-offset-4">{displayShellText(language, "四書合參 · 昭梧判讀依據", "四书合参 · 昭梧判断依据", "Four classical sources · Our reading method", "四書に基づく分析方法", "네 가지 고전과 분석 방식", "चार ग्रंथ और विश्लेषण पद्धति")}</Link></p>
            </div>
          </details>
        ) : null}
        {!isWutongStudy && <p className="text-sm leading-7"><Link to="/" hash="birth-form" className="inline-flex min-h-11 items-center rounded-full bg-pine px-5 font-medium text-white" onClick={() => trackConversion("content_cta_clicked", { source: "site_footer", destination: "birth_form" })}>{displayShellText(language, "免費排盤，先看核心解讀", "免费排盘，先看核心解读", "Create my free chart", "無料で命盤を作る", "무료 명반 만들기", "मुफ़्त चार्ट बनाएँ")}</Link></p>}
        <ul className="zhaowu-footer-legal" aria-label={displayShellText(language, "法律資訊", "法律信息", "Legal", "法的情報", "법적 고지", "कानूनी")}>
          <li><Link to="/about">{displayShellText(language, "關於昭梧", "关于昭梧", "About ZHAOWU", "昭梧について", "ZHAOWU 소개", "ZHAOWU के बारे में")}</Link></li>
          <li><Link to="/privacy">{displayShellText(language, "隱私權政策", "隐私权政策", "Privacy", "プライバシー", "개인정보", "गोपनीयता")}</Link></li>
          <li><Link to="/terms">{displayShellText(language, "服務條款", "服务条款", "Terms", "利用規約", "이용약관", "शर्तें")}</Link></li>
          <li><Link to="/copyright">{displayShellText(language, "版權聲明", "版权声明", "Copyright", "著作権", "저작권", "कॉपीराइट")}</Link></li>
        </ul>
        {!user?.isOwner ? <p className="zhaowu-member-link text-sm leading-7"><Link to="/member" className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream/80 px-5 font-medium text-ink underline-offset-4" data-member-entry>{displayShellText(language, "會員登入／註冊", "会员登录／注册", "Sign in / Sign up", "ログイン／登録", "로그인／가입", "साइन इन／साइन अप")}</Link></p> : null}
        <p className="text-xs leading-6 text-ink-mute">{!isWutongStudy && <><Link to="/history" className="underline underline-offset-4">{displayShellText(language, "我的報告", "我的报告", "My reports", "履歴", "내 보고서", "मेरी रिपोर्ट")}</Link> · </>}{displayShellText(language, "無需註冊，報告會加密保存在這台裝置的瀏覽器", "无需注册，报告会加密保存在这台设备的浏览器", "No registration required. Reports are stored in this browser on this device.", "登録不要。レポートはこの端末のブラウザに保存されます。", "가입 없이 이 기기의 브라우저에 저장됩니다.", "पंजीकरण की आवश्यकता नहीं; रिपोर्ट इस ब्राउज़र में सहेजी जाती हैं।")}</p>
        {isSerialVol1 ? (
          <p className="mx-auto my-2 max-w-md px-2 text-xs leading-6 text-ink-mute" data-serial-footer-copyright>
            {serialCopyrightNotice(locale)}
          </p>
        ) : null}
        <p className="font-display text-xs tracking-[0.22em] text-ink-mute">{t("brand")}<span className="ml-2">ZHAOWU</span></p>
        <p className="mt-1 text-xs text-ink-mute" data-site-copyright>
          {displayShellText(
            language,
            serialCopyrightData.siteFooter["zh-Hant"],
            serialCopyrightData.siteFooter["zh-Hans"],
            serialCopyrightData.siteFooter.en,
            serialCopyrightData.siteFooter.en,
            serialCopyrightData.siteFooter.en,
          )}
          <span aria-hidden="true"> · </span>
          <a href="/feed.xml" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {displayShellText(language, "訂閱 RSS", "订阅 RSS", "Subscribe via RSS", "RSS で購読", "RSS 구독", "RSS से सदस्यता लें")}
          </a>
        </p>
      </footer> : null}
    </div>
  );
}
