# Design: use-workers-cache

## Context

- `page-cache.ts` 以 Cache API 存放頁面，鍵包含部署版本，並把 `Accept` 簡化成 HTML 與 Markdown 兩種。
- Workers Cache 在執行 Worker 之前檢查，鍵是路徑、查詢參數、部署版本與 `Vary` 列出的標頭原文。沒有 `Cache-Control` 的 200 回應會存 2 小時。

## Goals

- 命中時不執行 Worker，減少累積的 CPU 時間

## Non-Goals

- 消除第一次開啟某一頁時的渲染；這要靠付費方案
- 跨部署沿用快取：舊頁面指向的檔案在部署後不存在

## Decisions

### Decision: 保留原本的快取，前面再加一層

**Choice**: Worker 內的快取不變，另以 `Cloudflare-CDN-Cache-Control` 告訴 Workers Cache 剩下多少時間可用；瀏覽器收到的 `Cache-Control` 不變。

**Rationale**: 各瀏覽器的 `Accept` 不同，在前面那層是不同的項目；第二種瀏覽器進來時，內層仍能直接回應而不用渲染。

**Alternatives considered**:

- 只留 Workers Cache：每種瀏覽器各要渲染一次

### Decision: 目前時刻

**Choice**: 頁面產生後經過的時間在 0 到 30 分鐘之間時，相信裝置時鐘；否則視為裝置時鐘不準，改用伺服器回應時的時刻。

**Rationale**: 命中時 Worker 不執行，無法在送出當下寫入時刻；多數裝置會自動對時。

**Alternatives considered**:

- 另外請求目前時刻：每一頁多一個會執行 Worker 的請求

### Decision: 啟動時先渲染一次

**Choice**: 在 Worker 的啟動階段渲染首頁與實驗室頁，期間以不會執行的替代品取代計時器，處理請求前還原。

**Rationale**: 第一次執行要編譯程式，時間是之後的數倍；啟動階段有獨立的 1 秒額度。

**Alternatives considered**:

- 不處理：新的執行個體的第一個請求最容易超過額度

## Risks / Trade-offs

- [Risk] 靜態檔也計入每天 10 萬次的免費額度 → Mitigation: 檔名帶雜湊的檔案瀏覽器會存一年；告知使用者，流量變大時改用付費方案
- [Risk] 裝置時鐘快 30 分鐘以內時，即時數值會跟著快 → Mitigation: 多數裝置自動對時

## Open Questions

（無）

## Deferred Findings

（無）
