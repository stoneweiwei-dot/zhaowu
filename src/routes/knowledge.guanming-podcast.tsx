import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-meta";
import { useI18n, type Locale } from "@/lib/i18n";

function tr(locale: Locale, hant: string, hans: string, en: string) {
  return locale === "en" ? en : locale === "zh-Hans" ? hans : hant;
}

interface Episode {
  title: string;
  description: string;
  pubDate: string;
  dateFormatted: string;
  audioUrl: string;
  duration?: string;
}

interface ApiEpisodePayload {
  title?: unknown;
  description?: unknown;
  pubDate?: unknown;
  audioUrl?: unknown;
  duration?: unknown;
}


interface EpisodePlayerProps {
  src: string;
  locale: Locale;
  durationLabel?: string;
}

function EpisodePlayer({ src, locale, durationLabel }: EpisodePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () => {
      document.querySelectorAll('audio').forEach((a) => {
        if (a !== audio) a.pause();
      });
      setIsPlaying(true);
    };
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration);
    const handleWaiting = () => setStatus('loading');
    const handleCanPlay = () => setStatus('idle');
    const handleError = () => setStatus('error');

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); } else { void audioRef.current.play().catch(() => setStatus('error')); }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return '--:--';
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="seal-border flex w-full items-center gap-3 rounded-2xl bg-paper p-3">
      <audio ref={audioRef} src={src} preload="none" />
      
      <button
        type="button"
        aria-label={isPlaying ? tr(locale, "暫停", "暂停", "Pause") : tr(locale, "播放", "播放", "Play")}
        onClick={togglePlay}
        disabled={status === 'error'}
        className="flex-shrink-0 w-11 h-11 rounded-full bg-cinnabar flex items-center justify-center text-white disabled:opacity-50"
      >
        {status === 'loading' ? (
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
            {isPlaying ? <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /> : <path d="M8 5v14l11-7z" />}
          </svg>
        )}
      </button>

      {status === 'error' ? (
        <span className="text-xs text-cinnabar font-display truncate">
          {tr(locale, '播放失敗', '播放失败', 'Playback failed')}
        </span>
      ) : (
        <>
          <span className="text-xs text-ink-soft tabular-nums">{formatTime(currentTime)}</span>
          <input
            type="range"
            className="flex-1 accent-cinnabar h-1 cursor-pointer"
            min={0}
            max={duration || 0}
            step={0.1}
            aria-label={tr(locale, '播放進度', '播放进度', 'Playback progress')}
            value={currentTime}
            onChange={(e) => { if (audioRef.current) audioRef.current.currentTime = Number(e.target.value) }}
          />
          <span className="text-xs text-ink-soft tabular-nums">
            {duration ? formatTime(duration) : (durationLabel || '--:--')}
          </span>
        </>
      )}
    </div>
  );
};


function episodeAudioSrc(audioUrl: string): string {
  try {
    const id = new URL(audioUrl).pathname.split("/").pop()?.replace(/\.mp3$/i, "");
    if (id) return `/api/guanming-podcast-audio?ep=${encodeURIComponent(id)}`;
  } catch {
    // fall through to direct url
  }
  return audioUrl;
}

function durationLabelOf(duration?: string): string | undefined {
  if (!duration) return undefined;
  if (/^\d+$/.test(duration)) {
    const total = Number(duration);
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }
  return duration;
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

        const res = await fetch("/api/guanming-podcast");
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const json = await res.json() as { ok?: unknown; episodes?: unknown };
        if (cancelled) return;

        if (!json || json.ok !== true || !Array.isArray(json.episodes)) {
          throw new Error("Invalid API payload");
        }

        const parsed: Episode[] = [];

        for (const rawEp of json.episodes as ApiEpisodePayload[]) {
          const rawTitle = typeof rawEp.title === "string" ? rawEp.title.trim() : "";
          if (!/^(?:昭梧)?[觀观]命\s*[・·:：|｜-]?\s*(?:第.+[課课]|[每每][週周]一集)/.test(rawTitle)) {
            continue;
          }

          const audioUrl = typeof rawEp.audioUrl === "string" ? rawEp.audioUrl.trim() : "";
          if (!audioUrl) {
            continue;
          }

          const description = typeof rawEp.description === "string" ? rawEp.description.trim() : "";
          const pubDate = typeof rawEp.pubDate === "string" ? rawEp.pubDate.trim() : "";
          const duration = typeof rawEp.duration === "string" ? rawEp.duration.trim() : undefined;

          let dateFormatted = "";
          if (pubDate) {
            const parsedDate = new Date(pubDate);
            if (!isNaN(parsedDate.getTime())) {
              const yyyy = parsedDate.getFullYear();
              const mm = String(parsedDate.getMonth() + 1).padStart(2, "0");
              const dd = String(parsedDate.getDate()).padStart(2, "0");
              dateFormatted = `${yyyy}-${mm}-${dd}`;
            }
          }

          parsed.push({
            title: rawTitle,
            description,
            pubDate,
            dateFormatted,
            audioUrl,
            duration,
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
            "昭梧觀命：每週一集，命、勢、選。",
            "昭梧观命：每周一集，命、势、选。",
            "Zhao Wu Guanming: Weekly Lesson on Destiny, Momentum, and Choice."
          )}
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-ink-soft">
          {tr(
            locale,
            "夜月公爵與玄鑒對談，每週一集約六分鐘：命是局，勢是風，選是你手裡的那一步。免費收聽，新集自動上架。",
            "夜月公爵与玄鉴对谈，每周一集约六分钟：命是局，势是风，选是你手里的那一步。免费收听，新集自动上架。",
            "Duke Noctiluca in dialogue with Xuanjian. Weekly 6-minute episodes: Destiny is the layout, momentum is the wind, and choice is your move. Free to listen, with new episodes automatically synced."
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
                <EpisodePlayer
                  src={episodeAudioSrc(ep.audioUrl)}
                  locale={locale}
                  durationLabel={durationLabelOf(ep.duration)}
                />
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
