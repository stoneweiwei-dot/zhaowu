import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { parseLanguagePath } from "@/lib/language-routing.js";
import { useI18n } from "@/lib/i18n";
import { SERIES_TITLE, SERIES_TITLE_EN } from "@/lib/novel-vol1";
import { SerialHubView } from "@/components/series-hub-view";
import { ContentContinuation } from "@/components/content-continuation";

export const Route = createFileRoute("/serial")({ head: pageHead, component: SerialIndexPage });

function SerialIndexPage() {
  const { locale } = useI18n();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const rest = parseLanguagePath(pathname).rest.replace(/\/+$/, "") || "/";
  if (rest !== "/serial") return <Outlet />;
  const vol1Title =
    locale === "en"
      ? `${SERIES_TITLE_EN} · 《九天破妄記》`
      : locale === "zh-Hans"
      ? "《九天破妄记》·卷一"
      : SERIES_TITLE;
  return (
    <>
      <SerialHubView />
      <div className="serial-reader-shell pt-0">
        <ContentContinuation
          currentPath="/serial"
          next={{
            to: "/serial/vol1",
            title: vol1Title,
            note: locale === "en" ? "Chapters 1–3 free · Chapter 4 onward in Volume 1" : locale === "zh-Hans" ? "前三章免费 · 第四章起收录于卷一全本" : "前三章免費 · 第四章起收錄於卷一全本",
          }}
          related={[
            {
              to: "/knowledge/xiuxian-cultivation",
              title: locale === "en" ? "Cultivation: holding your destiny in your own hands" : locale === "zh-Hans" ? "修仙：把命运修在自己手里" : "修仙：把命運修在自己手裡",
            },
            {
              to: "/knowledge/nine-heavens-lamps",
              title: locale === "en" ? "Beyond Nine Heavens · Four lamps" : locale === "zh-Hans" ? "九重天外，无人掌灯 · 缘起四境" : "九重天外，無人掌燈 · 緣起四境",
            },
            {
              to: "/#sky-events",
              title: locale === "en" ? "The Sky Now" : locale === "zh-Hans" ? "此时天象" : "此時天象",
            },
          ]}
        />
      </div>
    </>
  );
}
