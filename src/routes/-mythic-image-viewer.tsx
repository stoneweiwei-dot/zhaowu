import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject } from "react";
import type { Locale } from "@/lib/i18n";
import "./-mythic-image-viewer.css";

function trapDialogTab(event: ReactKeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const focusables = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((node) => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden" && !node.hidden);
  if (focusables.length === 0) {
    event.preventDefault();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement as HTMLElement | null;
  if (event.shiftKey) {
    if (!active || active === first || !focusables.includes(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (!active || active === last || !focusables.includes(active)) {
    event.preventDefault();
    first.focus();
  }
}

type ViewerLayer = "closed" | "open" | "fullscreen";

function nativeFullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

/** iOS Safari typically does not support requestFullscreen on non-video elements. */
export function canUseNativeFullscreen(element: HTMLElement | null): boolean {
  if (!element) return false;
  if (document.fullscreenEnabled === false) return false;
  const withWebkit = element as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
  return typeof (element.requestFullscreen ?? withWebkit.webkitRequestFullscreen) === "function";
}

async function requestNativeFullscreen(element: HTMLElement) {
  const withWebkit = element as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
  const request = element.requestFullscreen ?? withWebkit.webkitRequestFullscreen;
  if (typeof request !== "function") return;
  try {
    await request.call(element);
  } catch {
    // CSS fake-fullscreen remains available when the native API rejects.
  }
}

async function exitNativeFullscreen() {
  if (!nativeFullscreenElement()) return;
  const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> };
  const exit = document.exitFullscreen ?? doc.webkitExitFullscreen;
  if (typeof exit !== "function") return;
  try {
    await exit.call(document);
  } catch {
    // Already exited or unsupported.
  }
}

export function useImageViewerFullscreen(dialogRef: RefObject<HTMLDialogElement | null>, open: boolean) {
  const [fullscreen, setFullscreen] = useState(false);
  const layerRef = useRef<ViewerLayer>("closed");
  const suppressPopRef = useRef(false);
  const exitingFsRef = useRef(false);

  const setLayer = useCallback((layer: ViewerLayer) => {
    layerRef.current = layer;
    setFullscreen(layer === "fullscreen");
    dialogRef.current?.classList.toggle("is-fullscreen", layer === "fullscreen");
    if (layer === "fullscreen") dialogRef.current?.setAttribute("data-fullscreen", "true");
    else dialogRef.current?.removeAttribute("data-fullscreen");
  }, [dialogRef]);

  const exitFullscreen = useCallback(async (fromPop = false) => {
    if (exitingFsRef.current || layerRef.current !== "fullscreen") {
      if (layerRef.current !== "fullscreen") await exitNativeFullscreen();
      return;
    }
    exitingFsRef.current = true;
    try {
      if (!fromPop) {
        suppressPopRef.current = true;
        setLayer("open");
        history.back();
      } else {
        setLayer("open");
      }
      await exitNativeFullscreen();
    } finally {
      exitingFsRef.current = false;
    }
  }, [setLayer]);

  const enterFullscreen = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || layerRef.current === "fullscreen") return;
    setLayer("fullscreen");
    history.pushState({ zhaowuViewer: "fullscreen" }, "", location.href);
    if (canUseNativeFullscreen(dialog)) void requestNativeFullscreen(dialog);
  }, [dialogRef, setLayer]);

  const handleClosed = useCallback(() => {
    void exitNativeFullscreen();
    const layer = layerRef.current;
    setLayer("closed");
    const steps = layer === "fullscreen" ? 2 : layer === "open" ? 1 : 0;
    if (steps) {
      suppressPopRef.current = true;
      history.go(-steps);
    }
  }, [setLayer]);

  const onDialogClick = useCallback((event: ReactMouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    if (layerRef.current === "fullscreen") void exitFullscreen(false);
    else event.currentTarget.close();
  }, [exitFullscreen]);

  const onImageClick = useCallback(() => {
    if (layerRef.current === "fullscreen") void exitFullscreen(false);
    else dialogRef.current?.close();
  }, [dialogRef, exitFullscreen]);

  useEffect(() => {
    if (!open) return;
    if (layerRef.current === "closed") {
      history.pushState({ zhaowuViewer: "open" }, "", location.href);
      layerRef.current = "open";
    }

    const onPop = () => {
      if (suppressPopRef.current) {
        suppressPopRef.current = false;
        return;
      }
      if (layerRef.current === "fullscreen") {
        void exitFullscreen(true);
        return;
      }
      if (layerRef.current === "open") {
        layerRef.current = "closed";
        setFullscreen(false);
        void exitNativeFullscreen();
        dialogRef.current?.close();
      }
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (layerRef.current !== "fullscreen") return;
      event.preventDefault();
      event.stopPropagation();
      void exitFullscreen(false);
    };

    const onFsChange = () => {
      if (!nativeFullscreenElement() && layerRef.current === "fullscreen") {
        void exitFullscreen(false);
      }
    };

    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, [open, dialogRef, exitFullscreen]);

  return { fullscreen, enterFullscreen, exitFullscreen, handleClosed, onDialogClick, onImageClick };
}

/** Keep the original link usable without JavaScript; enhance it with an in-page viewer. */
export function MythicImageViewer({ src, label, locale, children, className }: {
  src: string; label: string; locale: Locale; children: ReactNode; className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const { fullscreen, enterFullscreen, handleClosed, onDialogClick, onImageClick } = useImageViewerFullscreen(dialog, open);
  const closeText = locale === "en" ? "Close image" : locale === "zh-Hans" ? "关闭图片" : "關閉圖片";
  const originalText = locale === "en" ? "Full size" : locale === "zh-Hans" ? "查看原图" : "查看原圖";
  return <>
    <a ref={trigger} className={className} href={src} aria-label={label} onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.current?.showModal) return;
      event.preventDefault();
      setFailed(false);
      setOpen(true);
      dialog.current.showModal();
    }}>{children}</a>
    <dialog ref={dialog} className={fullscreen ? "hq-image-viewer is-fullscreen" : "hq-image-viewer"} data-fullscreen={fullscreen ? "true" : undefined} aria-label={label} onKeyDown={trapDialogTab} onClose={() => {
      handleClosed();
      setOpen(false);
      trigger.current?.focus({ preventScroll: true });
    }} onClick={onDialogClick}>
      <button type="button" className="hq-image-viewer-close" onClick={() => dialog.current?.close()} autoFocus>{closeText} <span aria-hidden="true">×</span></button>
      <button type="button" className="hq-image-viewer-original" onClick={enterFullscreen} aria-pressed={fullscreen} hidden={fullscreen}>{originalText}</button>
      {open && (failed
        ? <p className="hq-image-viewer-error" role="status">{locale === "en" ? "The image could not be loaded. Please close and try again." : locale === "zh-Hans" ? "图片加载失败，请关闭后重试。" : "圖片載入失敗，請關閉後重試。"}</p>
        : <img src={src} alt={label} onError={() => setFailed(true)} onClick={onImageClick} />)}
    </dialog>
  </>;
}
