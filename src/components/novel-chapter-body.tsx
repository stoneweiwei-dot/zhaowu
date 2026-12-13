import { SerialChapterIllustrations } from "@/components/serial-image-frame";
import type { SerialChapterSlug } from "@/lib/serial-images";
import type { ChapterResult } from "@/lib/novel-chapter-reader";

export type ChapterReadLang = "zh" | "en" | "bilingual";

export function NovelChapterBody({
  result,
  retry,
  locked,
  pending,
  unavailable,
  retryLabel,
  readLang = "zh",
  chapterSlug,
}: {
  result: ChapterResult;
  retry: () => void;
  locked: string;
  pending: string;
  unavailable: string;
  retryLabel: string;
  readLang?: ChapterReadLang;
  chapterSlug: SerialChapterSlug;
}) {
  if (result.state === "ready") {
    const enParagraphs = result.paragraphsEn;
    if (readLang === "en" && enParagraphs?.length) {
      return (
        <div lang="en" data-novel-vol1-paid-body data-serial-prose-lang="en" className="mt-4 space-y-3 text-[15px] leading-8 text-ink-soft">
          <SerialChapterIllustrations chapter={chapterSlug} lines={enParagraphs} language="en">
            {enParagraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          </SerialChapterIllustrations>
        </div>
      );
    }
    if (readLang === "bilingual" && enParagraphs?.length) {
      const count = Math.max(result.paragraphs.length, enParagraphs.length);
      return (
        <div data-novel-vol1-paid-body data-serial-prose-lang="bilingual" className="mt-4 space-y-5 text-[15px] leading-8 text-ink-soft">
          <SerialChapterIllustrations chapter={chapterSlug} lines={result.paragraphs}>
            {Array.from({ length: count }, (_, i) => {
              const chinese = result.paragraphs[i] ? (
                <p key="zh" lang="zh-Hant" className="serial-bilingual-zh">{result.paragraphs[i]}</p>
              ) : null;
              const english = enParagraphs[i] ? (
                <p key="en" lang="en" className="serial-bilingual-en">{enParagraphs[i]}</p>
              ) : null;
              return (
                <div key={i} className="serial-bilingual-pair" data-paragraph-index={i}>
                  {chapterSlug === "ch11" || chapterSlug === "ch12" || chapterSlug === "ch13" || chapterSlug === "ch14" || chapterSlug === "ch15" || chapterSlug === "ch16" || chapterSlug === "ch17" || chapterSlug === "ch18" || chapterSlug === "ch19" || chapterSlug === "ch20" || chapterSlug === "ch21" ? [english, chinese] : [chinese, english]}
                </div>
              );
            })}
          </SerialChapterIllustrations>
        </div>
      );
    }
    return (
      <div lang="zh-Hant" data-novel-vol1-paid-body data-serial-prose-lang="zh" className="mt-4 space-y-3 whitespace-pre-wrap text-[15px] leading-8 text-ink-soft">
        <SerialChapterIllustrations chapter={chapterSlug} lines={result.paragraphs}>
          {result.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        </SerialChapterIllustrations>
      </div>
    );
  }
  if (result.state === "locked") return <p className="mt-4 text-[15px] leading-8 text-ink-soft">{locked}</p>;
  return <div className="mt-4">
    <p role="status" className="text-[15px] leading-8 text-ink-soft">{result.state === "pending" ? pending : unavailable}</p>
    <button type="button" className="min-h-11 text-sm text-cinnabar underline underline-offset-4" onClick={retry}>{retryLabel}</button>
  </div>;
}
