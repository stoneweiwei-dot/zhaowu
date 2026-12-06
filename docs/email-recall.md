# 選填閱讀提醒

八字免費概要與各系統快速讀會查詢 email-leads 狀態。未啟用時保留原畫面。訪客主動勾選後才送出信箱、語言、系統與同意。email_leads 只有 service role 可讀寫，記錄同意、退訂及寄送時間，不記姓名、生辰、命盤、報告編號或 IP。重複訂閱不重寄，退訂後再次同意才重新起算。

## Stone 啟用步驟

1. 在 Resend 建立金鑰並完成寄件網域 SPF、DKIM 驗證。
2. 於目標 Supabase 專案安全設定 secrets `RESEND_API_KEY`、`EMAIL_FROM`（supabase secrets set）。兩者齊備即開放表單。
3. 套用 `20261205090000_email_leads.sql`。
4. 部署 `email-leads`、`email-recall-send`。寄送端點自行核對 service role Bearer。
5. 確認 workflow URL 與目標專案一致，在 GitHub 設同專案的 secret `SUPABASE_SERVICE_ROLE_KEY`，再設 variable `EMAIL_RECALL_ENABLED=true`。

GitHub Actions 每日 UTC 23:00 呼叫寄送函式。依同意時間滿一天、三天、七天逐封寄送，每次最多 80 封。信中只有靜態閱讀指引、樣本、系統及退訂連結。每次執行與手動觸發共用寄送額度。

## 關閉

將 GitHub variable 改為 false 可停排程。移除任一 Resend 設定即可停收名單並停止寄送。瀏覽器在新工作階段重新查詢狀態。保留 email-leads 端點與資料以處理既有退訂連結。
