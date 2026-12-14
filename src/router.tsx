import { createNovelRouterRewrite } from "./lib/novel-router";
import { createRouter } from "@tanstack/react-router";
import { parseLanguagePath } from "./lib/language-routing.js";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    rewrite: createNovelRouterRewrite(() =>
      typeof window === "undefined" ? "zh-Hant" : parseLanguagePath(window.location.pathname).language,
    ),
    routeTree,
    scrollRestoration: true,
  });
}
