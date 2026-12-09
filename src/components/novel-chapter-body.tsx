import type { ChapterResult } from "@/lib/novel-chapter-reader";

export function NovelChapterBody({ result, retry, locked, pending, unavailable, retryLabel }: {
  result: ChapterResult;
  retry: () => void;
  locked: string;
  pending: string;
  unavailable: string;
  retryLabel: string;
}) {
  if (result.state === "ready") return (
    <div lang="zh-Hant" data-novel-vol1-paid-body className="mt-4 space-y-3 whitespace-pre-wrap text-[15px] leading-8 text-ink-soft">
      {result.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
    </div>
  );
  if (result.state === "locked") return <p className="mt-4 text-[15px] leading-8 text-ink-soft">{locked}</p>;
  return <div className="mt-4">
    <p role="status" className="text-[15px] leading-8 text-ink-soft">{result.state === "pending" ? pending : unavailable}</p>
    <button type="button" className="min-h-11 text-sm text-cinnabar underline underline-offset-4" onClick={retry}>{retryLabel}</button>
  </div>;
}
