import { createRouter } from "@tanstack/react-router";
import { parseLanguagePath } from "./lib/language-routing.js";
import { createNovelSiteRewrite } from "./lib/novel-site";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    rewrite: createNovelSiteRewrite(() =>
      typeof window === "undefined" ? "zh-Hant" : parseLanguagePath(window.location.pathname).language,
    ),
    routeTree,
    scrollRestoration: true,
  });
}
