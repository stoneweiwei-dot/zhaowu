import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import {
  resolveSeriesVideoCoverUrl,
  resolveSeriesVideoEmbedUrl,
  seriesHubCopy,
  SERIES_VIDEOS,
  type SeriesVideoEntry,
} from "@/lib/series-hub-data";

export function SerialVideoPlayer({
  video,
  locale,
  title,
  loadLabel,
  posterId,
  format,
}: {
  video: SeriesVideoEntry;
  locale: Locale;
  title: string;
  loadLabel: string;
  posterId: string;
  format: "wide" | "short";
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`serial-video-frame serial-video-${format}`}>
      {loaded ? (
        <iframe
          src={`${resolveSeriesVideoEmbedUrl(video, locale)}?autoplay=1`}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          className="serial-video-poster"
          aria-label={`${title} — ${loadLabel}`}
          data-series-video-poster={posterId}
        >
          <img
            src={resolveSeriesVideoCoverUrl(video, locale)}
            alt={title}
            width={video.width}
            height={video.height}
            loading={posterId === "main" || posterId === "short" ? undefined : "lazy"}
            decoding="async"
            className="serial-video-poster-img"
          />
          <span className="serial-video-play-pill">
            <span className="serial-video-play-tri" aria-hidden="true">▶</span>
            <span>{loadLabel}</span>
          </span>
        </button>
      )}
    </div>
  );
}

export function SerialEnglishChapterVideo({
  chapter,
  title,
  youtubeId,
}: {
  chapter: string;
  title: string;
  youtubeId: string;
}) {
  return (
    <SerialVideoPlayer
      key={youtubeId}
      video={{ ...SERIES_VIDEOS.main, youtubeIdEn: youtubeId }}
      locale="en"
      title={title}
      loadLabel={seriesHubCopy("en").loadVideoLabel}
      posterId={chapter}
      format="wide"
    />
  );
}
