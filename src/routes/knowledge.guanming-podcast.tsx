import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { useI18n, type Locale } from "@/lib/i18n";

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

const FEED_URL =
  "https://muse.ai/podcasts/feed/1273469229173513/173c2689-cd5e-415b-a471-e4ecec53968d";

interface Episode {
  title: string;
  description: string;
  pubDate: string;
  dateFormatted: string;
  audioUrl: string;
  duration?: string;
}

export const Route = createFileRoute("/knowledge/guanming-podcast")({
  head: pageHead,
  component: GuanmingPodcastPage,
});

function GuanmingPodcastPage() {
  const { locale } = useI18n();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchFeed() {
      try {
        setLoading(true);
        setError(false);

        const res = await fetch(FEED_URL);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const xmlText = await res.text();
        if (cancelled) return;

        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlText, "text/xml");

        const items = Array.from(doc.querySelectorAll("item"));
        const parsed: Episode[] = [];

        for (const item of items) {
          const rawTitle = item.querySelector("title")?.textContent?.trim() ?? "";
          if (!/^觀命第.+課/.test(rawTitle)) {
            continue;
          }

          const rawDesc = item.querySelector("description")?.textContent ?? "";
          const cleanDesc = rawDesc.replace(/<[^>]+>/g, "").trim();

          const enclosure = item.querySelector("enclosure");
          const audioUrl = enclosure?.getAttribute("url") ?? "";
          if (!audioUrl) {
            continue;
          }

          const rawDate = item.querySelector("pubDate")?.textContent?.trim() ?? "";
          let dateFormatted = "";
          let timestamp = 0;
          if (rawDate) {
            const parsedDate = new Date(rawDate);
            if (!isNaN(parsedDate.getTime())) {
              timestamp = parsedDate.getTime();
              const yyyy = parsedDate.getFullYear();
              const mm = String(parsedDate.getMonth() + 1).padStart(2, "0");
              const dd = String(parsedDate.getDate()).padStart(2, "0");
              dateFormatted = `${yyyy}-${mm}-${dd}`;
            }
          }

          const itunesDuration =
            item.getElementsByTagName("itunes:duration")[0]?.textContent?.trim() ?? undefined;

          parsed.push({
            title: rawTitle,
            description: cleanDesc,
            pubDate: rawDate,
            dateFormatted,
            audioUrl,
            duration: itunesDuration,
          });
        }

        parsed.sort((a, b) => {
          const timeA = a.pubDate ? new Date(a.pubDate).getTime() : 0;
          const timeB = b.pubDate ? new Date(b.pubDate).getTime() : 0;
          return timeB - timeA;
        });

        if (!cancelled) {
          setEpisodes(parsed);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    }

    void fetchFeed();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto max-w-4xl space-y-5 pb-16">
      <header className="seal-border rounded-2xl bg-cream p-5 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.26em] text-cinnabar">
          {tr(locale, "昭梧 · 觀命 Podcast", "昭梧 · 观命 Podcast", "Zhao Wu · Guanming Podcast")}
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {tr(
            locale,
            "昭梧觀命：每日一課，命、勢、選。",
            "昭梧观命：每日一课，命、势、选。",
            "Zhao Wu Guanming: Daily Lesson on Destiny, Momentum, and Choice."
          )}
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-ink-soft">
          {tr(
            locale,
            "夜月公爵與玄鑒對談，每日一集約六分鐘：命是局，勢是風，選是你手裡的那一步。免費收聽，新集自動上架。",
            "夜月公爵与玄鉴对谈，每日一集约六分钟：命是局，势是风，选是你手里的那一步。免费收听，新集自动上架。",
            "Duke Noctiluca in dialogue with Xuanjian. Daily 6-minute episodes: Destiny is the layout, momentum is the wind, and choice is your move. Free to listen, with new episodes automatically synced."
          )}
        </p>
      </header>

      {loading && (
        <section className="seal-border rounded-2xl bg-cream p-8 text-center text-[15px] text-ink-soft">
          {tr(locale, "載入中…", "载入中…", "Loading episodes…")}
        </section>
      )}

      {!loading && error && (
        <section className="seal-border rounded-2xl bg-cream p-8 text-center text-[15px] text-ink-soft">
          {tr(
            locale,
            "暫時載不到集數，請稍後再來。",
            "暂时载不到集数，请稍后再来。",
            "Unable to load episodes at the moment. Please try again later."
          )}
        </section>
      )}

      {!loading && !error && episodes.length === 0 && (
        <section className="seal-border rounded-2xl bg-cream p-8 text-center text-[15px] text-ink-soft">
          {tr(locale, "尚無已發布的集數。", "尚无已发布的集数。", "No episodes published yet.")}
        </section>
      )}

      {!loading && !error && episodes.length > 0 && (
        <section className="space-y-4">
          {episodes.map((ep) => (
            <article
              key={ep.audioUrl}
              className="seal-border rounded-2xl bg-cream p-5 sm:p-8"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-ink sm:text-xl">
                  {ep.title}
                </h2>
                {ep.dateFormatted && (
                  <span className="text-xs text-ink-soft">{ep.dateFormatted}</span>
                )}
              </div>

              {ep.description && (
                <p className="mt-3 text-[15px] leading-7 text-ink-soft">
                  {ep.description}
                </p>
              )}

              <div className="mt-4">
                <audio controls preload="none" className="w-full min-h-11" src={ep.audioUrl} />
              </div>
            </article>
          ))}
        </section>
      )}

      <footer className="seal-border flex flex-col items-start justify-between gap-4 rounded-2xl bg-cream p-5 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">
            {tr(locale, "對講義與命盤有興趣？", "对讲义与命盘有兴趣？", "Interested in text lectures or your own chart?")}
          </h3>
          <p className="text-sm text-ink-soft">
            {tr(
              locale,
              "閱讀十七課完整文字版，或即刻排盤深入推演。",
              "阅读十七课完整文字版，或即刻排盘深入推演。",
              "Read the complete 17 written lessons or run your full natal chart directly."
            )}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link
            to="/knowledge/guanming-lessons"
            className="flex min-h-11 items-center justify-center rounded-xl border border-sand bg-paper px-4 py-2 text-center text-sm font-semibold text-ink hover:border-cinnabar focus:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar"
          >
            {tr(locale, "想看文字版講義", "想看文字版讲义", "Read Text Lectures")}
          </Link>
          <a
            href="/#birth-form"
            className="flex min-h-11 items-center justify-center rounded-xl bg-cinnabar px-5 py-2 text-center text-sm font-semibold text-white shadow hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-cinnabar"
          >
            {tr(locale, "排自己的盤", "排自己的盘", "Chart My Natal Map")}
          </a>
        </div>
      </footer>
    </main>
  );
}
