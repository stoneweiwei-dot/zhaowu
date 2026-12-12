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
  lines,
  language = "zh",
  children: paragraphs,
}: {
  chapter: SerialChapterSlug;
  lines: string[];
  language?: "zh" | "en";
  children: ReactElement[];
}) {
  const imagesAfter = new Map<number, SerialImageKey[]>();
  for (const place of CHAPTER_PLACES) {
    const slot = `${chapter}-${place}` as const;
    const anchor = getImage(slot)?.placement?.[language];
    if (!anchor) continue;

    const index = lines.findIndex((line) => line.includes(anchor));
    if (index >= 0) imagesAfter.set(index, [...(imagesAfter.get(index) ?? []), slot]);
  }

  return paragraphs.map((paragraph, index) => {
    const slots = imagesAfter.get(index);
    if (!slots) return paragraph;

    return (
      <Fragment key={paragraph.key}>
        {paragraph}
        {slots.map((slot) => <SerialImageFrame key={slot} slot={slot} />)}
      </Fragment>
    );
  });
}
