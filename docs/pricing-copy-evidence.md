# 定價頁文案審核

繁中、簡中、英文共用下列依據。表格列出代表章節；紫微、七政只列系統頁可核對的主題。所有系統均未寫入固定流年或逐月預測年數。

| 系統／項目 | 寫入內容 | 來源（檔案:行號） | 未寫入 |
| --- | --- | --- | --- |
| 八字 | 性格、關係、人生階段；四柱、節氣與有條件的真太陽時校正 | src/components/unified-birth-report.tsx:151–156、194–237；src/routes/sample-report.tsx:141；src/lib/bazi/calendar.ts:2；src/lib/bazi/chart.ts:216 | 大運起訖、固定年數 |
| 紫微斗數 | 宮位與時限；性格、關係、事業、財務與階段重心 | src/components/specialist-system-page.tsx:44–47、187–189 | 固定章名、大限年數 |
| 七政 | 七曜運行；性情、生活節奏、壓力反應 | src/components/specialist-system-page.tsx:49–52、187–189 | 固定章名、預測期間 |
| 西洋占星 | 本命行星、事業資源、關係家庭；行運依已計算相位與日期 | src/lib/astrology/report-protocol.ts:140–158、169–171；src/components/specialist-system-page.tsx:40–42 | 12–18 個月是行動規劃建議，未寫作保證涵蓋期間 |
| 印度占星 | 免費盤的當前三層大運與個別起訖；付費家族敘事、家庭劇本與建議；整宮制、Lahiri 近似值 | src/components/indian-astrology-page.tsx:27–33、204–213 | 固定預測年數；盤資料 JSON 未列為報告 PDF |
| 一掌經 | 前四世來自哪一道、四世合看；年月日時四宮、缺時辰只列三宮；本機報告紀錄 | src/components/palm-standalone.tsx:21、29–30、54–56、150–158 | 四世為象徵解讀，未換算為大運或曆年 |
| 生命靈數 | 人生角色、五項天賦、卡點、人生課題與現實行動；生日數字逐步加總 | src/routes/numerology.tsx:29、34、46–56 | 個人年或個人月期間 |
| 解鎖與重讀 | 同一瀏覽器保留網站資料，可憑付款憑證重新核對單系統權益 | src/components/report-access-gate.tsx:205；src/lib/report-access.ts:144–149、260–273、329–332 | 帳號綁定、跨裝置同步、永久保存、列印與 PDF 下載未取得七系統共通依據 |
| 退款與客服 | 連到現行服務條款 | src/lib/legal-content.ts:341–346 | 新退款期限、保證 |
