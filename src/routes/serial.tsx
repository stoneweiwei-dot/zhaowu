import { pageHead } from "@/lib/route-meta";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { SERIAL_AUTHOR, SERIES_TITLE, serialCopyrightNotice } from "@/lib/novel-vol1";
import { ContentContinuation } from "@/components/content-continuation";

export const Route = createFileRoute("/serial")({ head: pageHead, component: SerialIndexPage });

function SerialIndexPage() {
  const { locale } = useI18n();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isSerialIndex = pathname === "/serial" || pathname === "/serial/";
  if (!isSerialIndex) return <Outlet />;

  const copy = locale === "en"
    ? {
        eyebrow: "ZHAOWU · SERIAL INDEX",
        title: "Original Serial Fiction",
        lead: "A dedicated reading shelf for ZHAOWU's original long-form fiction. Start with Volume 1 — Chapters 1–3 are free to read without sign-in.",
        volLabel: "VOLUME 1 · AVAILABLE NOW",
        volSummary: "Follow the opening three free chapters and continue into Volume 1.",
        chaptersLabel: "Chapters 1–3 free · Chapter 4 onward in Volume 1",
        readCta: "Start reading Volume 1",
        ch1: "Chapter 1",
        ch2: "Chapter 2",
        ch3: "Chapter 3",
      }
    : locale === "zh-Hans"
      ? {
          eyebrow: "昭梧 · 连载目录",
          title: "原创长篇连载",
          lead: "收录昭梧原创长篇故事。目前开放第一卷《九天破妄记》，前三章免登录免费阅读。",
          volLabel: "第一卷 · 现正公开",
          volSummary: "从前三章免费试读开始，依章节顺序连续阅读《九天破妄记》·卷一。",
          chaptersLabel: "前三章免费 · 第四章起收录于卷一全本",
          readCta: "进入卷一开始阅读",
          ch1: "第一章",
          ch2: "第二章",
          ch3: "第三章",
        }
      : {
          eyebrow: "昭梧 · 連載目錄",
          title: "原創長篇連載",
          lead: "收錄昭梧原創長篇故事。目前開放第一卷《九天破妄記》，前三章免登入免費閱讀。",
          volLabel: "第一卷 · 現正公開",
          volSummary: "從前三章免費試讀開始，依章節順序連續閱讀《九天破妄記》·卷一。",
          chaptersLabel: "前三章免費 · 第四章起收錄於卷一全本",
          readCta: "進入卷一開始閱讀",
          ch1: "第一章",
          ch2: "第二章",
          ch3: "第三章",
        };

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 pb-14 pt-6" data-serial-index-page>
      <header className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <p className="text-xs tracking-[0.26em] text-cinnabar">{copy.eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">{copy.title}</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-ink-soft">{copy.lead}</p>
      </header>

      <article className="seal-border rounded-2xl bg-paper p-5 sm:p-8">
        <p className="text-xs tracking-[0.2em] text-cinnabar">{copy.volLabel}</p>
        <h2 className="mt-2 font-display text-2xl text-ink">
          <span lang="zh-Hant">{SERIES_TITLE}</span>
        </h2>
        <p className="mt-1 text-xs text-ink-mute">{SERIAL_AUTHOR}</p>
        <p className="mt-3 text-[15px] leading-7 text-ink-soft">{copy.volSummary}</p>
        <p className="mt-2 text-sm text-ink">{copy.chaptersLabel}</p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/serial/vol1"
            className="inline-flex min-h-11 items-center rounded-full bg-cinnabar px-5 py-2.5 text-sm font-medium text-cream"
          >
            {copy.readCta} →
          </Link>
          <a href="/serial/vol1#ch-1" className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-4 py-2 text-sm text-ink">
            {copy.ch1}
          </a>
          <a href="/serial/vol1#ch-2" className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-4 py-2 text-sm text-ink">
            {copy.ch2}
          </a>
          <a href="/serial/vol1#ch-3" className="inline-flex min-h-11 items-center rounded-full border border-line bg-cream px-4 py-2 text-sm text-ink">
            {copy.ch3}
          </a>
        </div>
        <p className="mt-6 border-t border-line pt-4 text-xs leading-6 text-ink-mute">
          {serialCopyrightNotice(locale)}
        </p>
      </article>

      <ContentContinuation
        currentPath="/serial"
        next={{
          to: "/serial/vol1",
          title: SERIES_TITLE,
          note: copy.chaptersLabel,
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
            to: "/sky-events",
            title: locale === "en" ? "The Sky Now" : locale === "zh-Hans" ? "此时天象" : "此時天象",
          },
        ]}
      />
    </main>
  );
}
