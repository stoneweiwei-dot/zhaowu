import { defaultParseSearch, defaultStringifySearch } from "@tanstack/react-router";
import { createNovelSiteRewrite, isInternalSerialPath, isNovelHost, isNovelPublicPath } from "./novel-site";

// TanStack normalizes repeated keys to a JSON array. Retain the original
// spelling only when canonicalizing the same reader page and the same search.
// Never copy a checkout query onto a link to a different page.
export function createNovelRouterRewrite(
  getLanguage: () => string,
  current: () => Location | URL | undefined = () => typeof window === "undefined" ? undefined : window.location,
) {
  const rewrite = createNovelSiteRewrite(getLanguage, () => current()?.hostname ?? "");
  return {
    input: rewrite.input,
    output: (args: { url: URL }) => {
      const url = rewrite.output(args);
      const source = current();
      if (!source?.search || !url.search || url.pathname !== source.pathname) return url;
      const reader = isNovelHost(source.hostname) ? isNovelPublicPath(source.pathname) : isInternalSerialPath(source.pathname);
      if (reader && defaultStringifySearch(defaultParseSearch(source.search)) === url.search) {
        url.search = source.search;
      }
      return url;
    },
  };
}
