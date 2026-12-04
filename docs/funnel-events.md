# 付費漏斗

在 PostHog 建立有順序的 Funnel，依下表加入五個事件。進站沒有 `system`，分析個別系統時，請在產盤、解鎖或付款步驟篩選。

| 步驟 | 事件 | 業務屬性與計數方式 |
| --- | --- | --- |
| 進站 | `zhaowu_visit` | 每個分頁工作階段一次。記錄 landing_path、locale、referrer_host，以及有效的 utm_source、utm_medium。 |
| 送出出生資料 | `zhaowu_birth_submitted` | system。八字依實際送出次數，一掌經每個工作階段一次。 |
| 產生命盤 | `chart_completed` | system。八字另帶 locale，同一工作階段依結果去重。其他系統依工作階段及系統去重。 |
| 點擊解鎖 | `unlock_clicked` | system、product。每次點擊計一次。 |
| 確認付款 | `zhaowu_purchase_confirmed` | system。共用 resolveReportAccess 驗證 Stripe 權益成功後，每個工作階段每系統一次。既有付款權益重新驗證也可能計入，不能作為訂單數。 |

七個系統均涵蓋進站、產盤、解鎖、確認付款。八字及一掌經有獨立送出表單。紫微、七政、西洋、印度、生命靈數沿用共用出生資料，沒有獨立送出事件。直接帶既有資料進入這些頁面時，可用「進站 → 產盤 → 點擊解鎖 → 確認付款」觀察轉換。

去重採用 sessionStorage。瀏覽器禁止存取時，事件可能重複。進站只保留 pathname，來源只保留 hostname，缺少來源時記 direct。活動標籤轉小寫，只接受英數、底線、連字號，最多 40 字元。標籤應使用公開活動代碼。事件不傳出生日期、出生時間、地點、姓名、電子郵件、報告 ID 或 Stripe session。PostHog 使用既有匿名工作階段識別碼。

## Email 現況

預設保留本機儲存的八字表單。啟用後，明確同意的訪客可收到三封閱讀提醒，每封可退訂。信箱不進入轉換事件。啟用、排程與關閉方式見 [Email 召回](email-recall.md)。
