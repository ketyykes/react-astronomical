# Proposal: add-page-cache

## Why

2026-12-28 實測預覽版，以一般瀏覽速度也有約 17% 的頁面回 503（Cloudflare 錯誤 1102，超過 CPU 上限）。多數頁面每次渲染要 10 到 37 毫秒，免費方案每次請求只有 10 毫秒。同一頁在短時間內的內容相同，沒有必要每次重算。

## What Changes

- 在 Worker 入口快取公開頁面的結果，短時間內的相同請求直接回應，不重新渲染
- 過期後先回應舊的內容，再於背景更新
- 含個人資料的網址、登入後的頁面、API 與 MCP 不快取

## Capabilities

### New Capabilities

- `page-cache`: 公開頁面的伺服器快取

### Modified Capabilities

（無）

## Impact

- 程式碼：`apps/web/workers/**`、`apps/web/vite.config.ts`（建置編號）
- 不更動 `packages/infra`；若之後開啟 Workers Cache 或升級方案，可以移除或保留
- 不影響：流量限制的計數、瀏覽器端不快取頁面的設定
