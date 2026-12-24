import {
  isInternalSerialPath,
  isNovelHost,
  isNovelPublicPath,
  isZhaowuHost,
  NOVEL_ORIGIN,
  toInternal,
  toPublic,
} from "../src/lib/novel-site.ts";
import {
  languagePath,
  ogLocaleFor,
  parseLanguagePath,
} from "../src/lib/language-routing.js";
import {
  buildSerialJsonLd,
  chapterBySlug,
  SERIAL_AUTHOR,
  SERIAL_COPYRIGHT_META,
  SERIES_TITLE,
  SERIES_TITLE_EN,
  VOL1_CHAPTERS,
} from "../src/lib/novel-vol1.ts";

const NOVEL_SITE_NAME = "九天破妄記 · The Ninefold Empyrean";
const NOVEL_OG_IMAGE = `${NOVEL_ORIGIN}/serial-gallery/i1-banner.webp`;

function escapeAttr(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function novelMetaFor(publicPath) {
  const { language, rest } = parseLanguagePath(publicPath);
  const trimmed = rest === "/" ? "/" : rest.replace(/\/+$/, "") || "/";
  const isEn = language === "en";
  const isHans = language === "zh-Hans";

  if (trimmed === "/") {
    return {
      language,
      rest: "/",
      title: isEn
        ? "The Ninefold Empyrean: A Chronicle of Maya's End | Original Serial Fiction"
        : isHans
        ? "九天破妄记｜昭梧・S 原创长篇仙侠连载"
        : "九天破妄記｜昭梧・S 原創長篇仙俠連載",
      description: isEn
        ? "Read The Ninefold Empyrean: A Chronicle of Maya's End, an original serial by S (ZHAOWU). Chapters 1–3 free."
        : isHans
        ? "阅读昭梧・S 原创长篇仙侠连载《九天破妄记》，前三章免费试读，随时接续阅读进度。"
        : "閱讀昭梧・S 原創長篇仙俠連載《九天破妄記》，前三章免費試讀，隨時接續閱讀進度。",
    };
  }

  if (trimmed === "/vol1") {
    return {
      language,
      rest: "/vol1",
      title: isEn
        ? `${SERIES_TITLE_EN} | Chapters`
        : isHans
        ? "《九天破妄记》·卷一｜章节目录"
        : `${SERIES_TITLE}｜章節目錄`,
      description: isEn
        ? "Volume 1 chapters of The Ninefold Empyrean: A Chronicle of Maya's End. Chapters 1–3 free to read."
        : isHans
        ? "《九天破妄记》·卷一章节目录，前三章免费试读。"
        : "《九天破妄記》·卷一章節目錄，前三章免費試讀。",
    };
  }

  const slug = trimmed.startsWith("/vol1/") ? trimmed.slice("/vol1/".length) : "";
  const chapter = slug ? chapterBySlug(slug) : null;
  if (chapter) {
    return {
      language,
      rest: trimmed,
      title: isEn
        ? `${chapter.titleEn} | The Ninefold Empyrean · Volume 1`
        : `${chapter.title}｜${SERIES_TITLE}`,
      description: isEn
        ? `Read ${chapter.titleEn} from The Ninefold Empyrean: A Chronicle of Maya's End (Volume 1).`
        : isHans
        ? `阅读《九天破妄记》·卷一 ${chapter.title}。${chapter.free ? "免费试读章节。" : "卷一全本章节。"}`
        : `閱讀《九天破妄記》·卷一 ${chapter.title}。${chapter.free ? "免費試讀章節。" : "卷一全本章節。"}`,
    };
  }

  return {
    language,
    rest: trimmed,
    title: isEn ? SERIES_TITLE_EN : SERIES_TITLE,
    description: isEn
      ? "The Ninefold Empyrean: A Chronicle of Maya's End — Volume 1."
      : "《九天破妄記》·卷一。",
  };
}

function renderNovelSitemap() {
  const routes = [
    "/",
    "/vol1/",
    ...VOL1_CHAPTERS.filter((ch) => !ch.hidden).map((ch) => `/vol1/${ch.slug}`),
  ];
  const urls = [];
  for (const zhPath of routes) {
    const enPath = zhPath === "/" ? "/en/" : `/en${zhPath}`;
    const zhLoc = `${NOVEL_ORIGIN}${zhPath}`;
    const enLoc = `${NOVEL_ORIGIN}${enPath}`;
    const alternates = [
      `    <xhtml:link rel="alternate" hreflang="zh-Hant" href="${zhLoc}"/>`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${enLoc}"/>`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${zhLoc}"/>`,
    ].join("\n");
    urls.push(`  <url><loc>${zhLoc}</loc>\n${alternates}\n  </url>`);
    urls.push(`  <url><loc>${enLoc}</loc>\n${alternates}\n  </url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

async function fetchInternalAsset(env, origin, internalPath) {
  const candidatePath =
    internalPath === "/serial" ||
    internalPath === "/serial/vol1" ||
    /^\/(?:zh-hans|en|ja|ko|hi|th|id|vi|fil)\/serial(?:\/vol1(?:\/ch0[1-3])?)?$/.test(internalPath) || /^\/serial\/vol1\/ch0[1-3]$/.test(internalPath)
      ? `${internalPath}/`
      : internalPath;

  let res = await env.ASSETS.fetch(new Request(new URL(candidatePath, origin).toString()));
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    if (loc) {
      res = await env.ASSETS.fetch(new Request(new URL(loc, origin).toString()));
    }
  }
  if (!res.ok) {
    const { language } = parseLanguagePath(internalPath);
    const fallbackRoot = language === "zh-Hant" ? "/" : `${languagePath("/", language)}/`;
    res = await env.ASSETS.fetch(new Request(new URL(fallbackRoot, origin).toString()));
  }
  return res;
}

function rewriteNovelHtml(response, canonicalPublicPath) {
  const meta = novelMetaFor(canonicalPublicPath);
  const canonicalUrl = `${NOVEL_ORIGIN}${canonicalPublicPath}`;
  const zhUrl = `${NOVEL_ORIGIN}${toPublic(meta.rest)}`;
  const enUrl = `${NOVEL_ORIGIN}${toPublic(languagePath(meta.rest, "en"))}`;
  const jsonLd = buildSerialJsonLd(
    NOVEL_ORIGIN,
    canonicalUrl,
    meta.title,
    meta.description,
    meta.language,
  );
  const headAdditions = [
    `<link rel="alternate" hreflang="zh-Hant" href="${escapeAttr(zhUrl)}" />`,
    `<link rel="alternate" hreflang="en" href="${escapeAttr(enUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeAttr(zhUrl)}" />`,
    `<meta name="author" content="${escapeAttr(SERIAL_AUTHOR)}" data-route-meta="serial" />`,
    `<meta name="copyright" content="${escapeAttr(SERIAL_COPYRIGHT_META)}" data-route-meta="serial" />`,
    `<script type="application/ld+json" data-serial-jsonld="true">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    ");

  return new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("lang", meta.language);
      },
    })
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[name="keywords"]', {
      element(el) {
        el.remove();
      },
    })
    .on('meta[name="apple-mobile-web-app-title"]', {
      element(el) {
        el.setAttribute("content", meta.language === "en" ? "The Ninefold Empyrean" : "九天破妄記");
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", canonicalUrl);
      },
    })
    .on('meta[property="og:site_name"]', {
      element(el) {
        el.setAttribute("content", NOVEL_SITE_NAME);
      },
    })
    .on('meta[property="og:locale"]', {
      element(el) {
        el.setAttribute("content", ogLocaleFor(meta.language));
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute("content", NOVEL_OG_IMAGE);
      },
    })
    .on('meta[property="og:image:alt"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute("content", NOVEL_OG_IMAGE);
      },
    })
    .on('meta[name="twitter:image:alt"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", canonicalUrl);
      },
    })
    .on('link[rel="alternate"]', {
      element(el) {
        const type = (el.getAttribute("type") || "").toLowerCase();
        if (el.getAttribute("hreflang") || type.includes("rss")) {
          el.remove();
        }
      },
    })
    .on('script[type="application/ld+json"]', {
      element(el) {
        el.remove();
      },
    })
    .on("head", {
      element(el) {
        el.append(headAdditions, { html: true });
      },
    })
    .transform(response);
}

function privateReaderResponse(response, url) {
  const headers = new Headers(response.headers);
  headers.set("Referrer-Policy", "no-referrer");
  if (url.search) headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function getHiddenSlug(pathname) {
  const { rest } = parseLanguagePath(pathname);
  const trimmed = rest === "/" ? "/" : rest.replace(/\/+$/, "") || "/";
  let slug = "";
  if (trimmed.startsWith("/serial/vol1/")) {
    slug = trimmed.slice("/serial/vol1/".length);
  } else if (trimmed.startsWith("/vol1/")) {
    slug = trimmed.slice("/vol1/".length);
  }
  if (!slug) return null;
  const chapter = chapterBySlug(slug);
  return chapter?.hidden ? slug : null;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (pathname.startsWith("/api/") || pathname.startsWith("/sb/")) {
    return context.next();
  }

  if (request.method !== "GET" && request.method !== "HEAD") return context.next();

  const rawHost = request.headers.get("host") || url.host || url.hostname;
  const host = rawHost.split(":")[0].toLowerCase();

  if (isZhaowuHost(host)) {
    // The homepage tile goes through the handoff even before cutover. Keep it
    // on the old reader by default, but allow explicit volume purchase restores.
    if (pathname === "/novel-handoff" || pathname === "/novel-handoff/" || pathname === "/novel-handoff/index.html") {
      const target = url.searchParams.get("to") || "/";
      if (!target.startsWith("/") || target.startsWith("//") || /[#\\\r\n]/.test(target) || !isNovelPublicPath(target)) {
        return new Response("Unknown novel page", { status: 404, headers: { "Cache-Control": "no-store" } });
      }
      const legacy = toInternal(target);
      if (env?.NOVEL_LEGACY_REDIRECT === "0" && parseLanguagePath(legacy.split("?")[0]).rest === "/serial") {
        return new Response(null, {
          status: 307,
          headers: { Location: legacy, "Cache-Control": "no-store" },
        });
      }
      const response = await context.next();
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store");
      headers.set("Referrer-Policy", "no-referrer");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    if (getHiddenSlug(pathname)) {
      const { language } = parseLanguagePath(pathname);
      const novelIndex = language === "zh-Hant" ? "/" : `${languagePath("/", language)}/`;
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${NOVEL_ORIGIN}${novelIndex}`,
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
        },
      });
    }

    // Legacy /serial cutover: 301 to matching novel.zhao-wu.com public URL.
    if (isInternalSerialPath(pathname)) {
      if (env?.NOVEL_LEGACY_REDIRECT === "0") {
        return privateReaderResponse(await context.next(), url);
      }
      if (url.searchParams.getAll("zw_legacy_reader").includes("1")) {
        return privateReaderResponse(await context.next(), url);
      }
      const target = `${toPublic(pathname)}${url.search}`;
      return new Response(null, {
        status: 301,
        headers: {
          Location: `${NOVEL_ORIGIN}${target}`,
          "Cache-Control": url.search ? "no-store" : "public, max-age=3600",
          "Referrer-Policy": "no-referrer",
        },
      });
    }
    return context.next();
  }

  if (!isNovelHost(host)) {
    return context.next();
  }

  if (pathname === "/robots.txt") {
    return new Response(
      "User-agent: *\nAllow: /\nSitemap: https://novel.zhao-wu.com/sitemap.xml\n",
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      },
    );
  }

  if (pathname === "/sitemap.xml") {
    return new Response(renderNovelSitemap(), {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  if (getHiddenSlug(pathname)) {
    const { language } = parseLanguagePath(pathname);
    const novelIndex = language === "zh-Hant" ? "/" : `${languagePath("/", language)}/`;
    return new Response(null, {
      status: 302,
      headers: {
        Location: novelIndex,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  }

  if (isInternalSerialPath(pathname)) {
    const canonicalPath = toPublic(pathname);
    return new Response(null, {
      status: url.search ? 307 : 301,
      headers: {
        Location: `${canonicalPath}${url.search}`,
        "Cache-Control": url.search ? "no-store" : "public, max-age=3600",
        "Referrer-Policy": "no-referrer",
      },
    });
  }

  if (!isNovelPublicPath(pathname)) {
    return context.next();
  }

  const canonicalPath = toPublic(pathname);
  if (pathname !== canonicalPath) {
    return new Response(null, {
      status: url.search ? 307 : 301,
      headers: {
        Location: `${canonicalPath}${url.search}`,
        "Cache-Control": url.search ? "no-store" : "public, max-age=3600",
        "Referrer-Policy": "no-referrer",
      },
    });
  }

  const internalPath = toInternal(canonicalPath);
  const assetResponse = await fetchInternalAsset(env, url.origin, internalPath);
  if (!assetResponse.ok) return assetResponse;
  const contentType = assetResponse.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return assetResponse;
  return privateReaderResponse(rewriteNovelHtml(assetResponse, canonicalPath), url);
}
