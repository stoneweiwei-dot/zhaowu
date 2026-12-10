import { defineConfig } from "@playwright/test";

// This suite is deliberately loopback-only, with no real payment or local customer data.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "portable-report-backup.spec.ts",
  workers: 1,
  timeout: 65_000,
  use: {
    browserName: "webkit",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    baseURL: "http://127.0.0.1:4197",
    serviceWorkers: "block",
  },
  webServer: {
    command: "node_modules/.bin/vite --host 127.0.0.1 --port 4197",
    url: "http://127.0.0.1:4197",
    env: { ZHAOWU_E2E_NO_OVERLAY: "1" },
  },
});
