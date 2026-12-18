import { tanstackRouter } from "@tanstack/router-plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

function resolveReleaseId() {
  const fromEnvironment =
    process.env.ZHAOWU_RELEASE_ID ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA;
  if (fromEnvironment?.trim()) return fromEnvironment.trim();

  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "dev";
  }
}

const RELEASE_ID = resolveReleaseId();

function writeGeneratedPublicAssets(): Plugin {
  const write = () => {
    execFileSync(process.execPath, ["scripts/write-r96-assets.mjs"], {
      stdio: "inherit",
    });
    execFileSync(process.execPath, ["scripts/write-home-icons.mjs"], {
      stdio: "inherit",
    });
    execFileSync(process.execPath, ["scripts/write-release-assets.mjs"], {
      stdio: "inherit",
      env: { ...process.env, ZHAOWU_RELEASE_ID: RELEASE_ID },
    });
  };
  return {
    name: "zhaowu-generated-public-assets",
    buildStart() {
      write();
    },
    configureServer() {
      write();
    },
    transformIndexHtml(html) {
      return html.replaceAll("__ZHAOWU_RELEASE__", RELEASE_ID);
    },
  };
}

/**
 * Self-host the ffmpeg.wasm core (owner-only audio optimiser) so it no longer depends on jsDelivr.
 * The 31 MB binary is copied from the pinned devDependency into dist at build time and is never committed.
 */
function selfHostFfmpegCore(): Plugin {
  const files = ["ffmpeg-core.js", "ffmpeg-core.wasm"];
  return {
    name: "zhaowu-selfhost-ffmpeg-core",
    apply: "build",
    closeBundle() {
      // Pages rejects individual assets above 25 MiB; this WASM is about 31 MiB.
      // Keep the existing pinned CDN fallback for this optional owner-only tool.
      // Other hosts still receive the self-hosted pair.
      if (process.env.CF_PAGES === "1") {
        console.info("zhaowu-selfhost-ffmpeg-core: Pages asset limit; using existing CDN fallback.");
        return;
      }
      const from = "node_modules/@ffmpeg/core/dist/esm";
      const to = "dist/vendor/ffmpeg-core";
      if (!files.every((f) => existsSync(`${from}/${f}`))) {
        console.warn("zhaowu-selfhost-ffmpeg-core: @ffmpeg/core not installed; owner optimiser falls back to jsDelivr.");
        return;
      }
      mkdirSync(to, { recursive: true });
      for (const f of files) copyFileSync(`${from}/${f}`, `${to}/${f}`);
    },
  };
}

let verification: string | undefined;

export default defineConfig({
  base: "/",
  define: {
    __ZHAOWU_RELEASE_ID__: JSON.stringify(RELEASE_ID),
  },
  plugins: [
    {
      name: "google-site-verification",
      apply: "build",
      configResolved(config) { verification = config.env.VITE_GOOGLE_SITE_VERIFICATION?.trim(); },
      transformIndexHtml() {
        if (verification && /^[A-Za-z0-9_-]+$/.test(verification)) {
          return [{ tag: "meta", attrs: { name: "google-site-verification", content: verification }, injectTo: "head" }];
        }
      },
    },
    writeGeneratedPublicAssets(),
    selfHostFfmpegCore(),
    tailwindcss(),
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    tsconfigPaths(),
    react(),
  ],
  server: process.env.ZHAOWU_E2E_NO_OVERLAY === "1"
    ? { hmr: { overlay: false } }
    : undefined,
  build: {
    outDir: "dist",
    rollupOptions: {
      input: { index: "index.html", readingPreview: "ming-shi-xuan/index.html" },
      output: {
        // 首屏必載的 vendor 獨立分包，利於長效快取；不做 vendor 全包，
        // 免得只在 lazy route 用到的重依賴（如 tus-js-client）被拉進首屏預載。
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react-vendor";
          if (/node_modules[\\/]@tanstack[\\/]/.test(id)) return "router-vendor";
          if (/node_modules[\\/]zustand[\\/]/.test(id)) return "state-vendor";
          return undefined;
        },
      },
    },
    sourcemap: false,
  },
});
