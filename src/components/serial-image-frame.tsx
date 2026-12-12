import { Fragment, type ReactElement } from "react";
import { useI18n } from "@/lib/i18n";
import { SERIAL_IMAGES, type SerialChapterSlug, type SerialImage, type SerialImageKey } from "@/lib/serial-images";

export function SerialImageFrame({ slot }: { slot: string }) {
  const { locale } = useI18n();
  const image = getImage(slot);
  if (!image) return null;

  const language = locale === "en" ? "en" : locale === "zh-Hans" ? "zh-Hans" : "zh-Hant";
  const alt = image.alt[language] ?? image.alt["zh-Hant"];
  const caption = image.caption?.[language] ?? image.caption?.["zh-Hant"];

  return (
    <figure className="serial-illustration" data-serial-image={slot}>
      <img src={image.src} alt={alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}

function getImage(slot: string): SerialImage | null {
  return Object.prototype.hasOwnProperty.call(SERIAL_IMAGES, slot) ? SERIAL_IMAGES[slot as SerialImageKey] : null;
}

const CHAPTER_PLACES = [1, 2, 3, 4, 5] as const;

export function SerialChapterIllustrations({
  chapter,
  children: paragraphs,
}: {
  chapter: SerialChapterSlug;
  children: ReactElement[];
}) {
  const gaps = Math.max(0, paragraphs.length - 1);
  const places = CHAPTER_PLACES.slice(0, gaps);
  const imageAfter = new Map(
    places.map((place) => [
      Math.round((place * paragraphs.length) / (places.length + 1)) - 1,
      `${chapter}-${place}` as const,
    ]),
  );

  return paragraphs.map((paragraph, index) => {
    const slot = imageAfter.get(index);
    if (!slot) return paragraph;

    return (
      <Fragment key={paragraph.key}>
        {paragraph}
        <SerialImageFrame slot={slot} />
      </Fragment>
    );
  });
}
