# Proposal: use-workers-cache

## Why

渲染一頁的 CPU 時間超過 Workers 免費方案的上限。現有的頁面快取仍要先啟動 Worker 才能讀取，連續請求時約 13% 回 503（2026-12-28 實測 116 次有 15 次）。

## What Changes

- 在 `alchemy.run.ts` 開啟 Workers Cache：命中時由 Cloudflare 直接回應，不執行 Worker
- 回應以標頭告訴 Cloudflare 哪些可以存、存多久；登入、API、含生日的網址等明確標示不存
- 內容與時間無關的頁面（實驗室、系外行星等）在同一次部署內可存一天
- Worker 啟動時先渲染一次，降低第一個請求的 CPU 時間

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `page-cache`: 在 Worker 之前快取、依頁面類型決定時間、即時數值的計算方式

## Impact

- 程式碼：`packages/infra/alchemy.run.ts`（使用者 2026-12-28 授權）、`apps/web/workers/**`、`src/lib/server-clock.ts`
- 費用：開啟後，靜態檔的請求也計入 Workers 的請求數（免費方案每天 10 萬次）
- 相依套件：無新增
