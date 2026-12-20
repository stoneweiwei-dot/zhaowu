import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { useI18n, type Locale } from "@/lib/i18n";
import { GUANMING_TRACKS, STEM_CARD } from "@/lib/guanming-lessons";

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

export const Route = createFileRoute("/knowledge/guanming-lessons")({
  head: pageHead,
  component: GuanmingLessonsPage,
});

function GuanmingLessonsPage() {
  const { locale } = useI18n();

  return (
    <main className="mx-auto max-w-4xl space-y-5 pb-16">
      <header className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.26em] text-cinnabar">
          {tr(locale, "昭梧 · 命理知識", "昭梧 · 命理知识", "Zhao Wu · Metaphysics Knowledge")}
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {tr(locale, "觀命講義：十七課入門", "观命讲义：十七课入门", "Lectures on Life & Destiny: 17 Introductory Lessons")}
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-ink-soft">
          {tr(
            locale,
            "四條路線（八字、西洋占星、塔羅、易經）共十七課，每課約五分鐘，免費全放。先懂概念，再排自己的盤。",
            "四条路线（八字、西洋占星、塔罗、易经）共十七课，每课约五分钟，免费全放。先懂概念，再排自己的盘。",
            "Four learning tracks (BaZi, Western Astrology, Tarot, and I Ching) covering 17 lessons. Around 5 minutes each, completely free. Grasp the core concepts before charting your own map."
          )}
        </p>
      </header>

      {GUANMING_TRACKS.map((track) => (
        <section key={track.id} className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="text-2xl" aria-hidden="true">
              {track.icon}
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                {track.name}{" "}
                <span className="text-sm font-normal text-ink-soft">({track.en})</span>
              </h2>
            </div>
          </div>
          <p className="mt-2 text-[15px] leading-7 text-ink-soft">{track.desc}</p>

          <div className="mt-5 space-y-3">
            {track.lessons.map((lesson, idx) => (
              <details
                key={lesson.title}
                className="group rounded-xl border border-sand bg-paper p-4 transition-colors open:bg-paper"
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-display font-medium text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar">
                  <span className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sand text-xs font-semibold text-ink">
                      {idx + 1}
                    </span>
                    <span>{lesson.title}</span>
                  </span>
                  <span className="shrink-0 text-xs text-ink-soft">
                    {tr(
                      locale,
                      `約 ${lesson.mins} 分鐘`,
                      `约 ${lesson.mins} 分钟`,
                      `~${lesson.mins} mins`
                    )}
                  </span>
                </summary>

                <div className="mt-4 space-y-3 border-t border-sand/60 pt-4 text-[15px] leading-7 text-ink-soft">
                  {lesson.paras.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}

                  <div className="mt-4 rounded-lg bg-cream/70 p-3 text-sm">
                    <p className="font-semibold text-ink">
                      {tr(locale, "重點：", "重点：", "Key takeaway: ")}
                      <span className="font-normal text-ink-soft">{lesson.key}</span>
                    </p>
                    <p className="mt-2 font-semibold text-ink">
                      {tr(locale, "小練習：", "小练习：", "Exercise: ")}
                      <span className="font-normal text-ink-soft">{lesson.exercise}</span>
                    </p>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}

      <section className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <h2 className="font-display text-xl font-bold text-ink">
          {tr(locale, "十天干意象速查", "十天干意象速查", "Ten Heavenly Stems Imagery Quick Reference")}
        </h2>
        <p className="mt-1 text-xs text-ink-soft">
          {tr(
            locale,
            "兩兩一對，一陽一陰，用畫面記天干，解盤更清晰。出處：沉心苑 @chenghsin.tw（IG）。",
            "两两一对，一阳一阴，用画面记天干，解盘更清晰。出处：沉心苑 @chenghsin.tw（IG）。",
            "Paired in Yin and Yang. Remembering stems as visual imagery makes reading charts sharper. Source: @chenghsin.tw (IG)."
          )}
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-sm text-ink-soft">
            <thead>
              <tr className="border-b border-sand text-ink">
                <th className="py-2.5 font-semibold">
                  {tr(locale, "五行", "五行", "Element")}
                </th>
                <th className="py-2.5 font-semibold">
                  {tr(locale, "陽干與意象", "阳干与意象", "Yang Stem & Imagery")}
                </th>
                <th className="py-2.5 font-semibold">
                  {tr(locale, "陰干與意象", "阴干与意象", "Yin Stem & Imagery")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {STEM_CARD.map((row) => (
                <tr key={row.element}>
                  <td className="py-2.5 font-medium text-ink">{row.element}</td>
                  <td className="py-2.5">
                    <span className="font-semibold text-ink">{row.yang}</span> · {row.yangImage}
                  </td>
                  <td className="py-2.5">
                    <span className="font-semibold text-ink">{row.yin}</span> · {row.yinImage}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="seal-border flex flex-col items-start justify-between gap-4 rounded-2xl bg-cream p-5 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">
            {tr(locale, "讀完概念，排一次自己的盤", "读完概念，排一次自己的盘", "Grasped the concepts? Chart your own destiny.")}
          </h3>
          <p className="text-sm text-ink-soft">
            {tr(
              locale,
              "驗證學到的架構，或者用聽的每週一集繼續累積。",
              "验证学到的架构，或者用听的每周一集继续累积。",
              "Verify what you have learned, or continue daily via our audio series."
            )}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link
            to="/knowledge/guanming-podcast"
            className="flex min-h-11 items-center justify-center rounded-xl border border-sand bg-paper px-4 py-2 text-center text-sm font-semibold text-ink hover:border-cinnabar focus:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar"
          >
            {tr(locale, "昭梧觀命 Podcast 每週一集", "昭梧观命 Podcast 每周一集", "Zhao Wu Podcast Weekly Lessons")}
          </Link>
          <a
            href="/#birth-form"
            className="flex min-h-11 items-center justify-center rounded-xl bg-cinnabar px-5 py-2 text-center text-sm font-semibold text-white shadow hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar"
          >
            {tr(locale, "產生完整命盤", "产生完整命盘", "Generate Complete Chart")}
          </a>
        </div>
      </footer>
    </main>
  );
}
