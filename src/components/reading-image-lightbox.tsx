import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import "@/reading-prose.css";

const contentImages = `img:not(dialog img):is(
  [data-reading-prose] img, [data-novel-vol1-page] img,
  [data-result-section="04"] img, [data-indian-full-report] img,
  img[data-full-src], a.cursor-zoom-in img, a[data-image-view] img
)`;
const copy = {
  "zh-Hant": { open: "放大圖片", close: "關閉圖片", failed: "暫時無法載入圖片" },
  "zh-Hans": { open: "放大图片", close: "关闭图片", failed: "暂时无法加载图片" },
  en: { open: "Enlarge image", close: "Close image", failed: "Image unavailable" },
};

type Pointer = { x: number; y: number };

type Gallery = {
  src: string;
  alt: string;
  onClose: () => void;
  onStep?: (step: number) => void;
  onError?: () => void;
  controls?: ReactNode;
};

export function ReadingImageLightbox({ gallery }: { gallery?: Gallery }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { locale } = useI18n();
  const labels = copy[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fullImageRef = useRef<HTMLImageElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const unlockRef = useRef<(() => void) | null>(null);
  const zoomRef = useRef({ scale: 1, tx: 0, ty: 0, pointers: new Map<number, Pointer>(), dist: 0, baseScale: 1, pinched: false, startX: 0, startY: 0, baseTx: 0, baseTy: 0 });

  const galleryRef = useRef(gallery);
  galleryRef.current = gallery;
  const gallerySrc = gallery?.src;
  const isGallery = Boolean(gallery);

  function showViewer(dialog: HTMLDialogElement) {
    if (dialog.open) return;
    const { style: body } = document.body;
    const previous = { position: body.position, top: body.top, width: body.width };
    const scrollY = window.scrollY;
    dialog.showModal();
    body.position = "fixed";
    body.top = `-${scrollY}px`;
    body.width = "100%";
    unlockRef.current = () => {
      Object.assign(body, previous);
      window.scrollTo(0, scrollY);
      unlockRef.current = null;
    };
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    const fullImage = fullImageRef.current;
    const root = document.getElementById("root");
    if (!dialog || !fullImage || !root) return;

    const prepareImage = (image: HTMLImageElement) => {
      if (!image.alt && !image.hasAttribute("data-full-src")) return;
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

      // Images with data-full-src always open the viewer. Otherwise, existing illustration
      // links may point directly to the image — preserve links to pages.
      if (!image.hasAttribute("data-full-src") &&
        (link ? link.href !== image.src && link.href !== image.currentSrc : !image.hasAttribute("data-reading-zoom"))) return;
      const src = image.dataset.fullSrc || link?.href || image.currentSrc || image.src;
      if (!src || dialog.open) return;

      event.preventDefault();
      triggerRef.current = link ?? image;
      fullImage.alt = image.alt;
      fullImage.dataset.fallback = image.currentSrc || image.src;
      fullImage.src = src;
      resetZoom();
      showViewer(dialog);
    };

    function onKeyDown(event: KeyboardEvent) {
      if ((event.key === "Enter" || event.key === " ") && !event.repeat &&
        event.target instanceof HTMLImageElement && event.target.hasAttribute("data-reading-zoom")) {
        openImage(event);
      }
    }

    function resetZoom() {
      const z = zoomRef.current;
      z.scale = 1; z.tx = 0; z.ty = 0; z.pointers.clear(); z.pinched = false;
      applyTransform();
    }

    function applyTransform() {
      const z = zoomRef.current;
      const { clientWidth, clientHeight, naturalWidth, naturalHeight } = fullImage!;
      if (naturalWidth && naturalHeight) {
        const fit = Math.min(clientWidth / naturalWidth, clientHeight / naturalHeight);
        const limitX = Math.max(0, (naturalWidth * fit * z.scale - clientWidth) / 2);
        const limitY = Math.max(0, (naturalHeight * fit * z.scale - clientHeight) / 2);
        z.tx = Math.max(-limitX, Math.min(limitX, z.tx));
        z.ty = Math.max(-limitY, Math.min(limitY, z.ty));
      }
      fullImage!.style.transform = `translate(${z.tx}px, ${z.ty}px) scale(${z.scale})`;
    }

    function setScale(scale: number) {
      const z = zoomRef.current;
      z.scale = Math.min(4, Math.max(1, scale));
      if (z.scale === 1) { z.tx = 0; z.ty = 0; }
      applyTransform();
    }

    function distance(a: Pointer, b: Pointer) { return Math.hypot(a.x - b.x, a.y - b.y); }

    let tapTimer: number | undefined;

    function onPointerDown(event: PointerEvent) {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      const z = zoomRef.current;
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
      window.clearTimeout(tapTimer);
      z.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (z.pointers.size === 2) {
        const [a, b] = [...z.pointers.values()];
        z.dist = distance(a, b);
        z.baseScale = z.scale;
        z.pinched = true;
      } else if (z.pointers.size === 1) {
        z.startX = event.clientX; z.startY = event.clientY;
        z.baseTx = z.tx; z.baseTy = z.ty;
      }
    }

    function onPointerMove(event: PointerEvent) {
      const z = zoomRef.current;
      if (!z.pointers.has(event.pointerId)) return;
      z.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (z.pointers.size >= 2) {
        const pts = [...z.pointers.values()];
        const next = distance(pts[0], pts[1]) / Math.max(1, z.dist);
        setScale(z.baseScale * next);
        return;
      }
      if (z.scale > 1) {
        z.tx = z.baseTx + (event.clientX - z.startX);
        z.ty = z.baseTy + (event.clientY - z.startY);
        applyTransform();
      }
    }

    function onPointerUp(event: PointerEvent) {
      const z = zoomRef.current;
      if (!z.pointers.delete(event.pointerId)) return;
      if (z.pointers.size > 0) {
        const remaining = z.pointers.values().next().value;
        if (remaining) {
          z.startX = remaining.x;
          z.startY = remaining.y;
          z.baseTx = z.tx;
          z.baseTy = z.ty;
        }
        return;
      }
      const dx = event.clientX - z.startX;
      const dy = event.clientY - z.startY;
      const pinched = z.pinched;
      z.pinched = false;
      if (event.type !== "pointerup" || pinched || z.scale > 1) return;
      if (dy > 90 && Math.abs(dx) < 80) dialog!.close();
      else if (Math.abs(dx) > 80 && Math.abs(dy) < 80) galleryRef.current?.onStep?.(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        tapTimer = window.setTimeout(() => dialog!.close(), 350);
      }
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault();
      if (event.deltaY !== 0) {
        setScale(zoomRef.current.scale * (event.deltaY < 0 ? 1.15 : 1 / 1.15));
      }
    }

    function onDoubleClick() {
      window.clearTimeout(tapTimer);
      setScale(zoomRef.current.scale > 1 ? 1 : 2);
    }

    function onDialogKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dialog!.close();
      }
      if (event.key === "Tab") {
        const buttons = dialog!.querySelectorAll("button");
        const next = event.shiftKey ? buttons[buttons.length - 1] : buttons[0];
        const boundary = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
        if (document.activeElement === boundary) {
          event.preventDefault();
          (next as HTMLButtonElement | undefined)?.focus();
        }
      }
      if (event.key === "ArrowLeft") galleryRef.current?.onStep?.(-1);
      if (event.key === "ArrowRight") galleryRef.current?.onStep?.(1);
    }

    const close = () => { if (dialog.open) dialog.close(); };

    if (!isGallery) root.querySelectorAll<HTMLImageElement>(contentImages).forEach(prepareImage);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node instanceof HTMLImageElement && node.matches(contentImages)) prepareImage(node);
          node.querySelectorAll<HTMLImageElement>(contentImages).forEach(prepareImage);
        }
      }
    });
    if (!isGallery) {
      observer.observe(root, { childList: true, subtree: true });
      root.addEventListener("click", openImage);
      root.addEventListener("keydown", onKeyDown);
    }
    window.addEventListener("popstate", close);
    dialog.addEventListener("keydown", onDialogKey);
    fullImage.addEventListener("pointerdown", onPointerDown);
    fullImage.addEventListener("pointermove", onPointerMove);
    fullImage.addEventListener("pointerup", onPointerUp);
    fullImage.addEventListener("pointercancel", onPointerUp);
    fullImage.addEventListener("dblclick", onDoubleClick);
    dialog.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.clearTimeout(tapTimer);
      observer.disconnect();
      root.removeEventListener("click", openImage);
      root.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", close);
      dialog.removeEventListener("keydown", onDialogKey);
      fullImage.removeEventListener("pointerdown", onPointerDown);
      fullImage.removeEventListener("pointermove", onPointerMove);
      fullImage.removeEventListener("pointerup", onPointerUp);
      fullImage.removeEventListener("pointercancel", onPointerUp);
      fullImage.removeEventListener("dblclick", onDoubleClick);
      dialog.removeEventListener("wheel", onWheel);
      dialog.close();
      unlockRef.current?.();
    };
  }, [pathname, labels, isGallery]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!gallerySrc || !dialog) return;
    Object.assign(zoomRef.current, { scale: 1, tx: 0, ty: 0, pinched: false });
    zoomRef.current.pointers.clear();
    fullImageRef.current?.style.removeProperty("transform");
    showViewer(dialog);
  }, [gallerySrc, pathname, labels]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className="reading-image-lightbox"
      aria-label={gallery?.alt || labels.open}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onClose={() => {
        if (dialogRef.current?.open) return;
        unlockRef.current?.();
        if (galleryRef.current) {
          galleryRef.current.onClose();
          return;
        }
        fullImageRef.current?.removeAttribute("src");
        delete dialogRef.current!.dataset.imageFailed;
        if (fullImageRef.current) fullImageRef.current.style.transform = "";
        if (triggerRef.current?.isConnected) triggerRef.current.focus({ preventScroll: true });
        triggerRef.current = null;
      }}
    >
      <button className="reading-image-close" type="button" aria-label={labels.close} autoFocus onClick={() => dialogRef.current?.close()}>×</button>
      <img
        className="reading-image-full"
        ref={fullImageRef}
        src={gallery?.src}
        alt={gallery?.alt ?? ""}
        draggable={false}
        onLoad={() => { if (dialogRef.current) delete dialogRef.current.dataset.imageFailed; }}
        onError={(event) => {
          if (gallery?.onError) { gallery.onError(); return; }
          const image = event.currentTarget;
          if (image.dataset.fallback && image.src !== image.dataset.fallback) {
            image.src = image.dataset.fallback;
          } else if (dialogRef.current?.open) {
            dialogRef.current.dataset.imageFailed = "";
          }
        }}
      />
      <p className="reading-image-error" role="status">{labels.failed}</p>
      {gallery?.controls}
    </dialog>,
    document.body,
  );
}
