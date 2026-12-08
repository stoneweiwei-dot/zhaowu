import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import "@/reading-prose.css";

const contentImages = `img:not(dialog img):is(
  [data-reading-prose] img, [data-novel-vol1-page] img,
  [data-result-section="04"] img, [data-indian-full-report] img
)`;
const copy = {
  "zh-Hant": { open: "放大圖片", close: "關閉圖片" },
  "zh-Hans": { open: "放大图片", close: "关闭图片" },
  en: { open: "Enlarge image", close: "Close image" },
};

export function ReadingImageLightbox() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { locale } = useI18n();
  const labels = copy[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fullImageRef = useRef<HTMLImageElement>(null);
  const triggerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const fullImage = fullImageRef.current;
    const root = document.getElementById("root");
    if (!dialog || !fullImage || !root) return;

    const prepareImage = (image: HTMLImageElement) => {
      if (image.closest('a, button, summary, [role="button"]:not([data-reading-zoom]), [aria-hidden="true"]')) return;
      image.dataset.readingZoom = "";
      image.tabIndex = 0;
      image.setAttribute("role", "button");
      image.setAttribute("aria-haspopup", "dialog");
      image.setAttribute("aria-label", image.alt ? `${labels.open} — ${image.alt}` : labels.open);
    };

    const openImage = (event: MouseEvent | KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      const image = target instanceof HTMLImageElement ? target : link?.querySelector("img");
      if (!image?.matches(contentImages)) return;

      // Existing illustration links may point directly to the image. Preserve links to pages.
      if (link ? link.href !== image.src && link.href !== image.currentSrc : !image.hasAttribute("data-reading-zoom")) return;
      const src = link?.href || image.currentSrc || image.src;
      if (!src || dialog.open) return;

      event.preventDefault();
      triggerRef.current = link ?? image;
      fullImage.alt = image.alt;
      fullImage.src = src;
      dialog.showModal();
    };

    function onKeyDown(event: KeyboardEvent) {
      if ((event.key === "Enter" || event.key === " ") && !event.repeat &&
        event.target instanceof HTMLImageElement && event.target.hasAttribute("data-reading-zoom")) {
        openImage(event);
      }
    }

    root.querySelectorAll<HTMLImageElement>(contentImages).forEach(prepareImage);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node instanceof HTMLImageElement && node.matches(contentImages)) prepareImage(node);
          node.querySelectorAll<HTMLImageElement>(contentImages).forEach(prepareImage);
        }
      }
    });
    observer.observe(root, { childList: true, subtree: true });
    root.addEventListener("click", openImage);
    root.addEventListener("keydown", onKeyDown);
    return () => {
      observer.disconnect();
      root.removeEventListener("click", openImage);
      root.removeEventListener("keydown", onKeyDown);
      dialog.close();
    };
  }, [pathname, labels]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className="reading-image-lightbox"
      aria-label={labels.open}
      onClick={(event) => event.currentTarget.close()}
      onClose={() => {
        if (dialogRef.current?.open) return;
        fullImageRef.current?.removeAttribute("src");
        if (triggerRef.current?.isConnected) triggerRef.current.focus({ preventScroll: true });
        triggerRef.current = null;
      }}
    >
      <button type="button" aria-label={labels.close} autoFocus>×</button>
      <img ref={fullImageRef} alt="" />
    </dialog>,
    document.body,
  );
}
