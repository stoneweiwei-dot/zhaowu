import { RoyalRoadFictions } from "./royal-road-fictions";
import { SerialImageFrame } from "@/components/serial-image-frame";
import { SerialEnglishChapterVideo, SerialVideoPlayer } from "@/components/serial-video-player";
import { SERIAL_EN_VIDEOS } from "@/lib/serial-en-videos";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useI18n, type Locale } from "@/lib/i18n";
import { loadNovelChapter, type ChapterResult } from "@/lib/novel-chapter-reader";
import {
  chapterBySlug,
  readSerialProgress,
  serialCopyrightNotice,
  SERIES_PRICE_LABEL,
  splitEnChapterTitle,
  splitZhChapterTitle,
  splitZhSubtitlePhrases,
  VOL1_CHAPTERS,
  type SerialReadingProgress,
} from "@/lib/novel-vol1";
import type { CharacterEntry, GalleryItem, ShenzhaoCardOverlay } from "@/lib/series-hub-data";
import { seriesHubCopy, SERIES_VIDEOS } from "@/lib/series-hub-data";
import "@/serial-reader.css";

function localizedChapterTitle(item: { title: string; titleEn?: string }, locale: Locale) {
  if (locale === "en" && item.titleEn) return item.titleEn;
  const title = item.title;
  if (locale === "zh-Hans") {
    return title
      .replace("天條改制，人間為薪", "天条改制，人间为薪")
      .replace("藏鋒破曉", "藏锋破晓")
      .replace("燃燈入局", "燃灯入局")
      .replace("以骨為爐", "以骨为炉")
      .replace("瘴林問藥", "瘴林问药")
      .replace("鏡照業火，血破重圍", "镜照业火，血破重围");
  }
  return title;
}

function HubChapterTitle({ title, titleEn, locale }: { title: string; titleEn?: string; locale: Locale }) {
  if (locale === "en" && titleEn) {
    return (
      <span className="min-w-0">
        <span lang="en" className="block serial-heading-font text-base font-medium leading-snug">{titleEn}</span>
        <span lang="zh-Hant" className="serial-bilingual-sub">{title}</span>
      </span>
    );
  }
  return (
    <span className="serial-heading-font text-base font-medium">
      {localizedChapterTitle({ title, titleEn }, locale)}
    </span>
  );
}

function TocChapterTitle({ title, titleEn, locale }: { title: string; titleEn?: string; locale: Locale }) {
  if (locale === "en" && titleEn) {
    const enParts = splitEnChapterTitle(titleEn);
    const zhSubPhrases = splitZhSubtitlePhrases(title);
    return (
      <span className="serial-toc-heading" data-serial-toc-title="en">
        {enParts.label ? <span lang="en" className="serial-toc-kicker" data-serial-toc-kicker>{enParts.label}: </span> : null}
        <span lang="en" className="serial-toc-title serial-toc-title--en" data-serial-toc-name>
          {enParts.clauses.map((clause, idx) => (
            <span key={idx} className="serial-toc-clause">{idx > 0 ? " " : ""}{clause}</span>
          ))}
        </span>
        <span lang="zh-Hant" className="serial-bilingual-sub">
          {zhSubPhrases.map((phrase, idx) => (
            <span key={idx} className="serial-toc-phrase">{phrase}</span>
          ))}
        </span>
      </span>
    );
  }
  const localizedZh = localizedChapterTitle({ title, titleEn }, locale);
  const zhParts = splitZhChapterTitle(localizedZh);
  return (
    <span className="serial-toc-heading" data-serial-toc-title={locale}>
      {zhParts.label ? <span className="serial-toc-kicker" data-serial-toc-kicker>{zhParts.label}　</span> : null}
      <span className="serial-toc-title serial-toc-title--zh" data-serial-toc-name>
        {zhParts.clauses.map((phrase, idx) => (
          <span key={idx} className="serial-toc-phrase">{phrase}</span>
        ))}
      </span>
    </span>
  );
}

function CharacterCard({
  char,
  shenzhaoCard,
  expandLabel,
}: {
  char: CharacterEntry;
  shenzhaoCard: ShenzhaoCardOverlay;
  expandLabel: string;
}) {
  return (
    <article
      className={`serial-paper-card min-w-0 p-4 sm:p-5 ${char.hasPortraitSlot ? "sm:col-span-2" : ""}`}
      data-series-character={char.id}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs tracking-[0.12em] text-[#954433]">{char.role}</span>
        <span className="text-xs text-[#2c584b]">{char.title}</span>
      </div>
      <h3 className="serial-heading-font mt-1.5 text-lg font-semibold break-words">{char.name}</h3>
      <SerialImageFrame slot={`characters-${char.id}`} />
      {char.hasPortraitSlot ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 sm:items-start">
          <div className="serial-portrait-frame" data-shenzhao-portrait-slot>
            <img
              src={shenzhaoCard.portraitSrc}
              alt={shenzhaoCard.portraitAlt}
              width={800}
              height={1200}
              loading="lazy"
              decoding="async"
              className="serial-portrait-img"
            />
          </div>
          <div className="serial-shenzhao-card-stage" data-shenzhao-card>
            <img
              src={shenzhaoCard.bgSrc}
              alt={shenzhaoCard.bgAlt}
              width={960}
              height={1440}
              loading="lazy"
              decoding="async"
              className="serial-shenzhao-card-bg"
            />
            <div className="serial-card-cell serial-card-l1">
              <span className="serial-card-tag">{shenzhaoCard.leftTopRole}</span>
              <span className="serial-heading-font serial-card-name">{shenzhaoCard.leftTopName}</span>
            </div>
            <div className="serial-card-cell serial-card-l2">
              <span className="serial-card-val">{shenzhaoCard.leftMidTitle}</span>
              <span className="serial-card-sub">{shenzhaoCard.leftMidCultivation}</span>
            </div>
            <div className="serial-card-cell serial-card-l3">
              <span className="serial-card-sub">{shenzhaoCard.leftBotAppearance}</span>
            </div>
            <div className="serial-card-cell serial-card-m1">
              <span className="serial-card-summary">{shenzhaoCard.midSummary}</span>
            </div>
            <div className="serial-card-cell serial-card-circle-1">
              <span>{shenzhaoCard.medallions[0]}</span>
            </div>
            <div className="serial-card-cell serial-card-circle-2">
              <span>{shenzhaoCard.medallions[1]}</span>
            </div>
            <div className="serial-card-cell serial-card-circle-3">
              <span>{shenzhaoCard.medallions[2]}</span>
            </div>
            <div className="serial-card-cell serial-card-b1">
              <span>{shenzhaoCard.bottomCols[0]}</span>
            </div>
            <div className="serial-card-cell serial-card-b2">
              <span>{shenzhaoCard.bottomCols[1]}</span>
            </div>
            <div className="serial-card-cell serial-card-b3">
              <span>{shenzhaoCard.bottomCols[2]}</span>
            </div>
            <div className="serial-card-cell serial-card-b4">
              <span>{shenzhaoCard.bottomCols[3]}</span>
            </div>
          </div>
        </div>
      ) : null}
      <p className="mt-2.5 text-sm leading-7 text-ink break-words">{char.appearanceAndAbility}</p>
      <details className="serial-card-expand mt-2.5" data-series-expand-note={char.id}>
        <summary className="serial-expand-summary">{expandLabel}</summary>
        <p className="mt-2 text-xs leading-6 text-ink-soft break-words">{char.note}</p>
      </details>
    </article>
  );
}

export function SerialHubView() {
  const { locale } = useI18n();
  const copy = seriesHubCopy(locale);
  const [progress, setProgress] = useState<SerialReadingProgress | null>(null);
  const [paidStatus, setPaidStatus] = useState<ChapterResult | null>(null);
  const [activeArt, setActiveArt] = useState<GalleryItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    setProgress(readSerialProgress());
    const controller = new AbortController();
    void loadNovelChapter("vol1/ch04", controller.signal).then((result) => {
      if (!controller.signal.aborted) setPaidStatus(result);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (activeArt && !dlg.open) dlg.showModal();
    if (!activeArt && dlg.open) dlg.close();
  }, [activeArt]);

  const paid = paidStatus?.state === "ready";
  const publicCharacters = copy.characters.filter((c) => !c.spoiler);
  const spoilerCharacters = copy.characters.filter((c) => c.spoiler);
  const publicGallery = copy.galleryItems.filter((item) => !item.spoiler);
  const spoilerGallery = copy.galleryItems.filter((item) => item.spoiler);

  return (
    <main className="serial-reader-shell serial-hub-shell" data-serial-index data-series-hub>
      <p className="text-xs tracking-[0.22em] text-[#954433]">{copy.eyebrow}</p>

      <header className="serial-paper-card mt-3 p-5 sm:p-8" data-series-hero>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="serial-author-seal">{copy.authorSeal}</span>
          <span className="serial-schedule-pill">{copy.updateSchedule}</span>
        </div>

        <h1 className="serial-heading-font mt-4 text-3xl leading-tight sm:text-4xl">
          <span>{copy.title}</span>
          {copy.titleSub ? <span lang="zh-Hant" className="serial-bilingual-title-zh">{copy.titleSub}</span> : null}
        </h1>
        <p className="serial-heading-font mt-2 text-base leading-relaxed text-[#2c584b] sm:text-lg">
          {copy.subtitle}
        </p>

        <SerialImageFrame slot="intro" />

        <p className="mt-4 font-medium leading-7 text-ink">{copy.synopsisLead}</p>
        <p className="mt-2 text-[15px] leading-7 text-ink-soft sm:text-base">{copy.synopsisBody}</p>
        <RoyalRoadFictions locale={locale} />

        <div className="mt-4 border-t border-[rgba(44,88,75,0.16)] pt-4">
          <p className="text-xs font-medium tracking-[0.14em] text-[#2c584b]">{copy.sellingPointsTitle}</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-6 text-ink-soft">
            {copy.sellingPoints.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <span className="serial-seal-dot mt-2 shrink-0" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {progress ? (
          <div className="serial-resume-banner mt-5" data-serial-resume>
            <div className="min-w-0">
              <p className="text-xs tracking-[0.14em] text-[#2c584b]">
                <span className="serial-seal-dot mr-2" aria-hidden="true" />
                {locale === "en" ? `Continue Chapter ${progress.chapter}` : locale === "zh-Hans" ? `继续阅读第 ${progress.chapter} 章` : `繼續閱讀第 ${progress.chapter} 章`}
              </p>
              <div className="mt-1">
                <HubChapterTitle
                  title={progress.title}
                  titleEn={chapterBySlug(progress.slug)?.titleEn}
                  locale={locale}
                />
              </div>
            </div>
            <Link
              to="/serial/vol1/$chapter"
              params={{ chapter: progress.slug }}
              className="serial-btn-primary"
              data-serial-resume-link
            >
              {locale === "en" ? `Continue Chapter ${progress.chapter}` : locale === "zh-Hans" ? `继续阅读第 ${progress.chapter} 章` : `繼續閱讀第 ${progress.chapter} 章`}
            </Link>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/serial/vol1/$chapter" params={{ chapter: "ch01" }} className="serial-btn-primary" data-serial-start-ch01>
            {copy.startReading}
          </Link>
          <Link to="/serial/vol1" className="serial-btn-secondary" data-series-vol1-link>
            {copy.vol1TocCta}
          </Link>
        </div>
      </header>

      <section className="mt-10" aria-labelledby="series-world-heading" data-series-world>
        <h2 id="series-world-heading" className="serial-heading-font text-2xl font-semibold">
          {copy.worldTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">{copy.worldLead}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {copy.worldPillars.map((pillar) => (
            <article key={pillar.id} className="serial-paper-card min-w-0 p-4 sm:p-5" data-series-world-card={pillar.id}>
              <p className="text-xs tracking-[0.12em] text-[#954433]">{pillar.tag}</p>
              <h3 className="serial-heading-font mt-1.5 text-lg font-semibold break-words">{pillar.title}</h3>
              <p className="mt-2 text-sm leading-7 text-ink break-words">{pillar.body}</p>
              <SerialImageFrame slot={`worldview-${pillar.id}`} />
              <details className="serial-card-expand mt-2.5" data-series-expand-world={pillar.id}>
                <summary className="serial-expand-summary">{copy.expandLabel}</summary>
                <p className="mt-2 text-xs leading-6 text-ink-soft break-words">{pillar.detail}</p>
              </details>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="series-characters-heading" data-series-characters>
        <h2 id="series-characters-heading" className="serial-heading-font text-2xl font-semibold">
          {copy.charactersTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">{copy.charactersLead}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {publicCharacters.map((char) => (
            <CharacterCard
              key={char.id}
              char={char}
              shenzhaoCard={copy.shenzhaoCard}
              expandLabel={copy.expandLabel}
            />
          ))}
        </div>

        {spoilerCharacters.length > 0 ? (
          <details className="serial-paper-card mt-5 p-4" data-series-spoiler-characters>
            <summary className="serial-spoiler-summary">
              {copy.spoilerCharactersSummary}
            </summary>
            <p className="mt-2 text-xs leading-6 text-[#954433]">{copy.spoilerCharactersWarning}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {spoilerCharacters.map((char) => (
                <CharacterCard
                  key={char.id}
                  char={char}
                  shenzhaoCard={copy.shenzhaoCard}
                  expandLabel={copy.expandLabel}
                />
              ))}
            </div>
          </details>
        ) : null}
      </section>

      <section className="mt-10" aria-labelledby="series-toc-heading" data-series-toc>
        <h2 id="series-toc-heading" className="serial-heading-font text-2xl font-semibold">
          {copy.tocTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">{copy.tocLead}</p>
        <div className="serial-toc-list mt-4">
          {VOL1_CHAPTERS.filter((item) => !item.hidden).map((item) => (
            <Link
              key={item.slug}
              to="/serial/vol1/$chapter"
              params={{ chapter: item.slug }}
              className="serial-toc-item"
              data-current={progress?.slug === item.slug ? "true" : "false"}
              data-serial-toc-item={item.slug}
            >
              <TocChapterTitle title={item.title} titleEn={item.titleEn} locale={locale} />
              <span className={`shrink-0 whitespace-nowrap text-xs tracking-[0.12em] ${item.free || paid ? "text-[#2c584b]" : "text-[#954433]"}`}>
                {item.free ? copy.freeTag : paid ? copy.unlockedTag : copy.vol1Tag}
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs leading-6 text-ink-soft" data-series-unlock-note>
          {copy.unlockFooterNote.includes(SERIES_PRICE_LABEL)
            ? copy.unlockFooterNote
            : `${copy.unlockFooterNote} (${SERIES_PRICE_LABEL})`}{" "}
          <Link to="/serial/vol1" className="text-[#954433] underline underline-offset-4">
            {copy.unlockFooterLink}
          </Link>
        </p>
      </section>

      <section className="mt-10" aria-labelledby="series-videos-heading" data-series-videos>
        <h2 id="series-videos-heading" className="serial-heading-font text-2xl font-semibold">
          {copy.videosTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">{copy.videosLead}</p>
        <div className="mt-4 grid gap-4">
          <div className="serial-paper-card min-w-0 p-3 sm:p-4">
            <p className="serial-heading-font mb-2 text-sm font-medium">{copy.videoMainTitle}</p>
            <SerialVideoPlayer
              video={SERIES_VIDEOS.main}
              locale={locale}
              title={copy.videoMainTitle}
              loadLabel={copy.loadVideoLabel}
              posterId="main"
              format="wide"
            />
          </div>
          <div className="serial-paper-card min-w-0 p-3 sm:p-4">
            <p className="serial-heading-font mb-2 text-sm font-medium">{copy.videoShortTitle}</p>
            <SerialVideoPlayer
              video={SERIES_VIDEOS.short}
              locale={locale}
              title={copy.videoShortTitle}
              loadLabel={copy.loadVideoLabel}
              posterId="short"
              format="short"
            />
          </div>
          {locale === "en" ? VOL1_CHAPTERS.filter((item) => !item.hidden).map((item) => {
            const youtubeId = SERIAL_EN_VIDEOS[item.slug];
            if (!youtubeId) return null;
            return (
              <div key={item.slug} className="serial-paper-card min-w-0 p-3 sm:p-4" data-serial-chapter-video={item.slug}>
                <h3 className="mb-2">
                  <HubChapterTitle title={item.title} titleEn={item.titleEn} locale={locale} />
                </h3>
                <SerialEnglishChapterVideo
                  chapter={item.slug}
                  title={item.titleEn}
                  youtubeId={youtubeId}
                  chapterCover={`/serial/img/${item.slug}-1.webp`}
                />
              </div>
            );
          }) : null}
        </div>
        {locale === "en" ? (
          <p className="mt-4 text-sm">
            <a
              href="https://www.youtube.com/playlist?list=PLOdkPK-y7j6w"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#954433] underline underline-offset-4"
            >
              Watch the full playlist
            </a>
          </p>
        ) : null}
      </section>

      <section className="mt-10" aria-labelledby="series-gallery-heading" data-series-gallery>
        <h2 id="series-gallery-heading" className="serial-heading-font text-2xl font-semibold">
          {copy.galleryTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">{copy.galleryLead}</p>

        <div className="mt-4 grid gap-4">
          {publicGallery.map((item) => (
            <figure key={item.id} className="serial-paper-card overflow-hidden p-3 sm:p-4">
              <button
                type="button"
                onClick={() => setActiveArt(item)}
                className="serial-gallery-btn"
                aria-label={`${item.title} (${copy.zoomHint})`}
                data-gallery-open={item.id}
              >
                <img
                  src={item.src}
                  alt={item.title}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  className="serial-gallery-img"
                />
              </button>
              <figcaption className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <span className="serial-heading-font text-sm font-medium text-ink">{item.title}</span>
                <span className="text-xs text-[#2c584b]">{copy.zoomHint}</span>
              </figcaption>
              <p className="mt-1 text-xs leading-6 text-ink-soft">{item.caption}</p>
            </figure>
          ))}
        </div>

        {spoilerGallery.length > 0 ? (
          <details className="serial-paper-card mt-5 p-4" data-series-spoiler-gallery>
            <summary className="serial-spoiler-summary">
              {copy.spoilerSummary}
            </summary>
            <p className="mt-2 text-xs leading-6 text-[#954433]">{copy.spoilerWarning}</p>
            <div className="mt-3 grid gap-4">
              {spoilerGallery.map((item) => (
                <figure key={item.id} className="border-t border-[rgba(44,88,75,0.16)] pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveArt(item)}
                    className="serial-gallery-btn"
                    aria-label={`${item.title} (${copy.zoomHint})`}
                    data-gallery-open={item.id}
                  >
                    <img
                      src={item.src}
                      alt={item.title}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      decoding="async"
                      className="serial-gallery-img"
                    />
                  </button>
                  <figcaption className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="serial-heading-font text-sm font-medium text-ink">{item.title}</span>
                    <span className="text-xs text-[#2c584b]">{copy.zoomHint}</span>
                  </figcaption>
                  <p className="mt-1 text-xs leading-6 text-ink-soft">{item.caption}</p>
                </figure>
              ))}
            </div>
          </details>
        ) : null}
      </section>

      <section className="mt-10" aria-labelledby="series-follow-heading" data-series-follow>
        <h2 id="series-follow-heading" className="serial-heading-font text-xl font-semibold">
          {copy.followTitle}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">{copy.followLead}</p>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {copy.followChannels.map((ch) =>
            ch.href ? (
              <a
                key={ch.id}
                href={ch.href}
                target="_blank"
                rel="noopener noreferrer"
                className="serial-btn-secondary"
                data-series-social={ch.id}
              >
                {ch.label} · {ch.handle}
              </a>
            ) : (
              <span key={ch.id} className="serial-follow-slot" data-series-social={ch.id}>
                {ch.label} · {ch.handle}
              </span>
            ),
          )}
        </div>
      </section>

      <footer className="serial-copyright-box" data-serial-copyright>
        <p className="font-medium text-ink">
          <span className="serial-seal-dot mr-2" aria-hidden="true" />
          {copy.copyRightTitle} · {copy.authorSeal}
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

      <dialog
        ref={dialogRef}
        className="serial-lightbox"
        aria-label={activeArt?.title ?? copy.galleryTitle}
        onClose={() => setActiveArt(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setActiveArt(null);
        }}
      >
        {activeArt ? (
          <div className="serial-lightbox-inner">
            <div className="flex items-center justify-between gap-3 pb-3">
              <p className="serial-heading-font text-base font-medium">{activeArt.title}</p>
              <button
                type="button"
                onClick={() => setActiveArt(null)}
                className="serial-btn-secondary"
                data-lightbox-close
              >
                {copy.closeLightbox}
              </button>
            </div>
            <img
              src={activeArt.src}
              alt={activeArt.title}
              width={activeArt.width}
              height={activeArt.height}
              className="serial-lightbox-img"
            />
            <p className="mt-3 text-sm leading-6 text-ink-soft">{activeArt.caption}</p>
          </div>
        ) : null}
      </dialog>
    </main>
  );
}
