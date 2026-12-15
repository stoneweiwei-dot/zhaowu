import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { useI18n } from "@/lib/i18n";
import { SERIES_AUTHOR_BADGE, serialCopyrightNotice } from "@/lib/novel-vol1";
import { SerialVol1TocView } from "@/components/serial-reader";
import { ContentContinuation } from "@/components/content-continuation";

export const Route = createFileRoute("/serial/vol1")({ head: pageHead, component: NovelVol1Page });

function NovelVol1Page() {
  const { locale } = useI18n();
  const indexLabel = locale === "en" ? "Serial fiction index" : locale === "zh-Hans" ? "连载目录" : "連載目錄";
  const authorBadge = locale === "zh-Hans" ? "昭梧・S 原创" : locale === "en" ? "ZHAOWU · S Original" : SERIES_AUTHOR_BADGE;
  return (
    <>
      <SerialVol1TocView showCopyright={false} />
      <div className="serial-reader-shell pt-0" data-serial-eyebrow-note={locale === "en" ? "ZHAOWU · SERIAL" : undefined}>
        {locale === "zh-Hans" ? (
          <p className="mb-4 text-xs text-ink-mute" data-serial-script-note>
            本作正文以繁体呈现，保留原著语感。
          </p>
        ) : null}
        <footer className="serial-copyright-box" data-serial-copyright>
          <p lang={locale === "zh-Hant" ? "zh-Hant" : undefined} className="font-medium text-ink">
            <span className="serial-seal-dot mr-2" aria-hidden="true" />
            {authorBadge}
          </p>
          <p className="mt-2" data-royal-road-notice>
            English edition on Royal Road by ZhaowuS (official) —{" "}
            <a
              href="https://www.royalroad.com/profile/1155232"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#954433] underline underline-offset-4"
            >
              https://www.royalroad.com/profile/1155232
            </a>
          </p>
          <p className="mt-2" data-novel-vol1-copyright>
            {serialCopyrightNotice(locale)}
          </p>
        </footer>
        <ContentContinuation
          currentPath="/serial/vol1"
          prev={{
            to: "/serial",
            title: indexLabel,
          }}
          related={[
            { to: "/knowledge/xiuxian-cultivation", title: locale === "en" ? "Cultivation: holding your destiny in your own hands" : locale === "zh-Hans" ? "修仙：把命运修在自己手里" : "修仙：把命運修在自己手裡" },
            { to: "/knowledge/nine-heavens-lamps", title: locale === "en" ? "Beyond Nine Heavens · Four lamps" : locale === "zh-Hans" ? "九重天外，无人掌灯 · 缘起四境" : "九重天外，無人掌燈 · 緣起四境" },
            { to: "/#sky-events", title: locale === "en" ? "The Sky Now" : locale === "zh-Hans" ? "此时天象" : "此時天象" },
          ]}
        />
      </div>
    </>
  );
}
