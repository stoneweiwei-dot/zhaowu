import { useRouterState } from "@tanstack/react-router";
import { useDisplayLanguage } from "@/lib/display-language";
import { parseLanguagePath } from "@/lib/language-routing";
import { SITE_LOCALIZATION } from "@/lib/site-localization";
import "@/journey-navigation.css";

export function JourneyNavigation({ showHelp = true }: { showHelp?: boolean }) {
  const language = useDisplayLanguage((state) => state.language);
  const labels = SITE_LOCALIZATION[language].navigation;
  const path = useRouterState({ select: (state) => state.location.pathname });
  const normalized = parseLanguagePath(path).rest.replace(/\/+$/, "") || "/";
  const isWutongStudy = normalized === "/wutong-study";
  const isSerial = normalized === "/serial" || normalized.startsWith("/serial/");
  const items = [
    { href: "/", label: labels.home },
    { href: "/#birth-form", label: labels.book },
    { href: "/serial", label: labels.serial },
    { href: "/history", label: labels.reports },
  ].filter(item => !isWutongStudy || item.href === "/");

  const nav = (
    <nav className="zw-journey-nav" aria-label={labels.aria}>
      {items.map((item) => <a key={item.href} href={item.href} aria-current={normalized !== "/" && normalized === item.href ? "page" : undefined}>{item.label}</a>)}
      {showHelp ? <button type="button" className="zw-journey-help" onClick={() => window.dispatchEvent(new Event("zhaowu:open-guide"))}>{labels.help}</button> : null}
    </nav>
  );

  if (!isSerial) return nav;

  const menuLabel = language === "zh-Hans" ? "导航菜单" : language === "zh-Hant" ? "導覽選單" : "Menu";
  return (
    <details className="zw-serial-nav-fold" data-serial-nav-fold>
      <summary className="zw-serial-nav-fold__summary">
        <span>{menuLabel}</span>
        <span className="zw-serial-nav-fold__hint" aria-hidden="true">☰</span>
      </summary>
      {nav}
    </details>
  );
}
