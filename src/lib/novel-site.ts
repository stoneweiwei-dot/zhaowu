import { VOL1_CHAPTERS } from "./novel-vol1";
import {
  createLanguageRewrite,
  LANGUAGE_PREFIXES,
  languagePath,
  parseLanguagePath,
} from "./language-routing.js";

export const NOVEL_HOST = "novel.zhao-wu.com";
export const NOVEL_ORIGIN = "https://novel.zhao-wu.com";
export const ZHAOWU_ORIGIN = "https://zhao-wu.com";

export function isNovelHost(hostname: string): boolean {
  const host = String(hostname || "").trim().split(":")[0].toLowerCase();
  return host === NOVEL_HOST || host === "novel.localhost";
}

export function isZhaowuHost(hostname: string): boolean {
  const host = String(hostname || "").trim().split(":")[0].toLowerCase();
  return host === "zhao-wu.com" || host === "www.zhao-wu.com";
}

function splitPath(input: string): { pathname: string; suffix: string } {
  const raw = String(input || "/");
  const match = raw.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  const pathname = match?.[1] || "/";
  const suffix = (match?.[2] ?? "") + (match?.[3] ?? "");
  return { pathname: pathname.startsWith("/") ? pathname : `/${pathname}`, suffix };
}

function trimTrailingSlash(pathname: string): string {
  if (pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

// The same catalog drives the reader, sitemap and redirect allowlist.
const volumePaths = new Set(["/vol1", ...VOL1_CHAPTERS.map(({ slug }) => `/vol1/${slug}`)]);

/** True for internal serial page routes (`/serial`, `/serial/vol1`, `/serial/vol1/chNN`), excluding static assets like `/serial/img/*`. */
export function isInternalSerialPath(pathname: string): boolean {
  const { pathname: rawPath } = splitPath(pathname);
  const rest = trimTrailingSlash(parseLanguagePath(rawPath).rest);
  return rest === "/serial" || (rest.startsWith("/serial/") && volumePaths.has(rest.slice("/serial".length)));
}

/** True for public novel page paths (`/`, `/vol1`, `/vol1/chNN`) with optional language prefix. */
export function isNovelPublicPath(pathname: string): boolean {
  const { pathname: rawPath } = splitPath(pathname);
  const rest = trimTrailingSlash(parseLanguagePath(rawPath).rest);
  return rest === "/" || volumePaths.has(rest);
}

/** True for any path that belongs to the novel SPA (either public form or internal `/serial` form). */
export function isNovelAppPath(pathname: string): boolean {
  return isNovelPublicPath(pathname) || isInternalSerialPath(pathname);
}

/** Maps a public novel URL path (e.g. `/`, `/en/`, `/vol1/`, `/en/vol1/ch05?x=1#y`) to internal `/serial...` form. */
export function toInternal(path: string): string {
  const { pathname, suffix } = splitPath(path);
  const { language, rest } = parseLanguagePath(pathname);
  const trimmed = trimTrailingSlash(rest);
  if (trimmed === "/") {
    return `${languagePath("/serial", language)}${suffix}`;
  }
  if (volumePaths.has(trimmed)) {
    return `${languagePath(`/serial${trimmed}`, language)}${suffix}`;
  }
  if (isInternalSerialPath(pathname)) {
    return `${languagePath(trimmed, language)}${suffix}`;
  }
  return `${pathname}${suffix}`;
}

/** Maps an internal `/serial...` path (or public variant) to its canonical public novel path. */
export function toPublic(path: string): string {
  const { pathname, suffix } = splitPath(path);
  const { language, rest } = parseLanguagePath(pathname);
  const prefix = LANGUAGE_PREFIXES[language] ?? "";
  const trimmed = trimTrailingSlash(rest);
  if (trimmed === "/serial" || trimmed === "/") {
    return `${prefix ? `${prefix}/` : "/"}${suffix}`;
  }
  if (trimmed === "/serial/vol1" || trimmed === "/vol1") {
    return `${prefix}/vol1/${suffix}`;
  }
  if (isInternalSerialPath(pathname)) {
    return `${prefix}${trimmed.slice("/serial".length)}${suffix}`;
  }
  if (volumePaths.has(trimmed)) {
    return `${prefix}${trimmed}${suffix}`;
  }
  return `${pathname}${suffix}`;
}

/** Router rewrite for TanStack Router: on the novel host, maps clean public novel URLs <-> internal `/serial` routes while preserving language prefixes, query, and hash. */
export function createNovelSiteRewrite(
  getLanguage: () => string,
  getHostname: () => string = () => (typeof window === "undefined" ? "" : window.location.hostname),
) {
  const langRewrite = createLanguageRewrite(getLanguage);
  return {
    input: ({ url }: { url: URL }) => {
      if (isNovelHost(getHostname())) {
        url.pathname = parseLanguagePath(toInternal(url.pathname)).rest;
        return url;
      }
      return langRewrite.input({ url });
    },
    output: ({ url }: { url: URL }) => {
      if (isNovelHost(getHostname())) {
        url.pathname = toPublic(languagePath(url.pathname, getLanguage()));
        return url;
      }
      return langRewrite.output({ url });
    },
  };
}
