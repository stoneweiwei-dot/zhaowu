# 域名與正式站

- 平台契約：[docs/CLOUDFLARE-PAGES.md](CLOUDFLARE-PAGES.md)（`ZW-CF-2026.11.29-v1.0`）
- 正式 URL 與 canonical：`https://zhao-wu.com/`
- 正式平台與指定專案：Cloudflare Pages / `zhaowu-prod`（線上 `zhao-wu.com` 已由 Cloudflare Pages 提供服務並追蹤 `main`；但帳號切換至 `zhaowu-prod`、`www.zhao-wu.com` 綁定與跳轉在 `zhaowu-prod` 端目前仍為 **UNVERIFIED**）
- *(SUPERSEDED / HISTORICAL)* 原先的 Vercel Production project `stone-zhaowu-official` 與 Vercel DNS/TLS 規則已由 `docs/CLOUDFLARE-PAGES.md` 取代；`stone-zhaowu-official.vercel.app` 在 `vercel.json` 保留為歷史相容轉向規則（308 保留路徑與查詢參數轉向 `zhao-wu.com`），不列為 canonical，亦不作第二正式站。
- 大陸訪客端 Supabase 請求須經本網站同源 `/sb/*`；`src/lib/supabase-config.ts` 必須把正式主域名列入代理主機白名單（Cloudflare Pages 對應規則位於 `public/_redirects`，實機一致性目前 **UNVERIFIED**）。
- 新增正式網域時，先完成 Cloudflare Pages 專案（`zhaowu-prod`）domain、DNS 與 TLS 驗證，再更新代理白名單、canonical／Open Graph／Twitter metadata、robots、sitemap、llms 摘要與測試。保留既有入口的相容性。
- 自訂網域可改善入口可達性，但不保證所有中國大陸網路服務商都能連線。
