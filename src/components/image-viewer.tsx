import { useState } from "react";
import { ReadingImageLightbox } from "@/components/reading-image-lightbox";
import { useI18n } from "@/lib/i18n";
import "@/image-viewer.css";

export type ImageViewerItem = {
  id: string;
  alt: string;
  thumbnailUrl: string;
  fullImageUrl: string;
};

const COPY = {
  "zh-Hant": { close: "關閉", prev: "上一張", next: "下一張", fail: "圖片暫時無法載入", hint: "點按查看" },
  "zh-Hans": { close: "关闭", prev: "上一张", next: "下一张", fail: "图片暂时无法载入", hint: "点按查看" },
  en: { close: "Close", prev: "Previous", next: "Next", fail: "Image could not be loaded just now", hint: "Tap to view" },
} as const;

type Props = {
  items: ImageViewerItem[];
  index: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
};

export function ImageViewer({ items, index, onClose, onIndexChange }: Props) {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const item = items[index];
  const [failedUrl, setFailedUrl] = useState<string>();
  if (!item) return null;
  const failed = failedUrl === item.fullImageUrl;
  const step = (direction: number) => onIndexChange((index + direction + items.length) % items.length);

  return <ReadingImageLightbox gallery={{
    src: failed ? item.thumbnailUrl : item.fullImageUrl,
    alt: item.alt,
    onClose,
    onError: () => setFailedUrl(item.fullImageUrl),
    onStep: items.length > 1 ? step : undefined,
    controls: <>
      <span className="zhaowu-image-viewer-stage" aria-hidden="true" />
      {failed && <p className="zhaowu-image-viewer-status">{copy.fail}</p>}
      {items.length > 1 && <div className="zhaowu-image-viewer-nav">
        <button type="button" aria-label={copy.prev} onClick={() => step(-1)}>‹</button>
        <button type="button" aria-label={copy.next} onClick={() => step(1)}>›</button>
      </div>}
    </>,
  }} />;
}

export function viewerCopy(locale: "zh-Hant" | "zh-Hans" | "en") {
  return COPY[locale];
}
