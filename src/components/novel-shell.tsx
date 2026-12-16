import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useDisplayLanguage } from "@/lib/display-language";
import { useI18n } from "@/lib/i18n";
import { languagePath, parseLanguagePath } from "@/lib/language-routing.js";
import { isNovelHost, toPublic, ZHAOWU_ORIGIN } from "@/lib/novel-site";
import {
  SERIES_AUTHOR_BADGE,
  SERIES_SHORT_TITLE_EN,
  SERIES_SHORT_TITLE_ZH,
  serialCopyrightNotice,
} from "@/lib/novel-vol1";
import "@/serial-reader.css";

export function NovelShell({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const { setLanguage } = useDisplayLanguage();
  const pathname = useRouterState({
    select: (s) => s.location.pathname.replace(/\/+$/, "") || "/",
  });
  const internalRest = parseLanguagePath(pathname).rest.replace(/\/+$/, "") || "/";
  const onNovel = typeof window !== "undefined" && isNovelHost(window.location.hostname);

  const zhHref = onNovel ? toPublic(internalRest) : internalRest;
  const enHref = onNovel
    ? toPublic(languagePath(internalRest, "en"))
    : languagePath(internalRest, "en");

  const headerTitle =
    locale === "en"
      ? "The Ninefold Empyrean"
      : locale === "zh-Hans"
      ? "《九天破妄记》"
      : SERIES_SHORT_TITLE_ZH;

  const skipLabel =
    locale === "en"
      ? "Skip to main content"
      : locale === "zh-Hans"
      ? "跳到主要内容"
      : "跳到主要內容";

  const authorBadge =
    locale === "zh-Hans"
      ? "昭梧・S 原创"
      : locale === "en"
      ? SERIES_AUTHOR_BADGE
      : SERIES_AUTHOR_BADGE;

  const privacyLabel =
    locale === "en" ? "Privacy" : locale === "zh-Hans" ? "隐私权政策" : "隱私權政策";
  const termsLabel =
    locale === "en" ? "Terms" : locale === "zh-Hans" ? "服务条款" : "服務條款";

  const switchLang = (event: React.MouseEvent<HTMLAnchorElement>, target: "zh-Hant" | "en") => {
    event.preventDefault();
    setLanguage(target);
  };

  return (
    <div className="novel-shell min-h-dvh overflow-x-hidden" data-novel-shell>
      <a className="zhaowu-skip-link" href="#zhaowu-main-content">
        {skipLabel}
      </a>

      <header className="novel-shell-header" data-novel-shell-header>
        <div className="novel-shell-header-inner">
          <Link to="/serial" className="novel-shell-title" data-novel-shell-title>
            {headerTitle}
          </Link>

          <div className="novel-shell-header-right">
            <nav
              className="novel-shell-lang"
              aria-label={locale === "en" ? "Language" : "語言切換"}
              data-novel-lang-toggle
            >
              <a
                href={zhHref}
                hrefLang="zh-Hant"
                aria-current={locale !== "en" ? "page" : undefined}
                className={locale !== "en" ? "novel-shell-lang-link is-active" : "novel-shell-lang-link"}
                onClick={(event) => switchLang(event, "zh-Hant")}
              >
                中文
              </a>
              <span className="novel-shell-lang-sep" aria-hidden="true">|</span>
              <a
                href={enHref}
                hrefLang="en"
                aria-current={locale === "en" ? "page" : undefined}
                className={locale === "en" ? "novel-shell-lang-link is-active" : "novel-shell-lang-link"}
                onClick={(event) => switchLang(event, "en")}
              >
                English
              </a>
            </nav>

            <a
              href={`${ZHAOWU_ORIGIN}/`}
              className="novel-shell-brand"
              data-novel-shell-brand
            >
              by 昭梧 ZHAOWU
            </a>
          </div>
        </div>
      </header>

      <div
        id="zhaowu-main-content"
        key={pathname}
        tabIndex={-1}
        className="zhaowu-route-fade relative z-10"
      >
        {children}
      </div>

      <footer className="novel-shell-footer" data-novel-shell-footer>
        <div className="novel-shell-footer-inner">
          <p className="novel-shell-footer-author">
            <span className="serial-seal-dot mr-2" aria-hidden="true" />
            <span>{authorBadge}</span>
          </p>
          <p className="novel-shell-footer-copy" data-serial-footer-copyright>
            {serialCopyrightNotice(locale)}
          </p>
          <p className="novel-shell-footer-rr" data-royal-road-notice>
            English edition on Royal Road by ZhaowuS (official) —{" "}
            <a
              href="https://www.royalroad.com/profile/1155232"
              target="_blank"
              rel="noopener noreferrer"
              className="novel-shell-footer-link"
            >
              https://www.royalroad.com/profile/1155232
            </a>
          </p>
          <p className="novel-shell-footer-legal">
            <a href={`${ZHAOWU_ORIGIN}/privacy`} className="novel-shell-footer-link">
              {privacyLabel}
            </a>
            <span aria-hidden="true"> · </span>
            <a href={`${ZHAOWU_ORIGIN}/terms`} className="novel-shell-footer-link">
              {termsLabel}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

export { SERIES_SHORT_TITLE_EN };
