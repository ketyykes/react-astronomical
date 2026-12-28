# Design: add-page-cache

## Context

- 頁面只依網址與 `Accept` 決定內容；主題與登入狀態在瀏覽器端處理，伺服器沒有讀取 cookie。
- `entry.server.tsx` 讓瀏覽器不儲存頁面（`no-store`），因為頁面含有「現在」的數值。
- Cloudflare 的 Cache API 只在同一個據點有效，不支援 `stale-while-revalidate`。文件對它在 `workers.dev` 是否有效的說法不一致，部署後要實測。

## Goals

- 熱門頁面在多數情況下不耗用渲染的 CPU

## Non-Goals

- 保證完全沒有 1102；第一次請求仍需渲染，根治需要付費方案
- 更動部署設定；那需要使用者授權

## Decisions

### Decision: 在 Worker 入口以 Cache API 實作

**Choice**: 入口先查快取，沒有才載入並執行 React Router。存入的副本使用自己的 `Cache-Control`，並記下存入時間；取出時還原成原本的標頭，另加 `Age`。

**Rationale**: 命中時完全不執行應用程式。

**Alternatives considered**:

- Workers Cache：效果更好，但要修改 `alchemy.run.ts`，等使用者決定
- 只存在記憶體：每個執行個體各自一份，命中率低

### Decision: 時間

**Choice**: 1 分鐘內視為最新，最久使用 10 分鐘。

**Rationale**: 星空與行星位置在 10 分鐘內的變化看不出來；太空站位置與倒數由瀏覽器依目前時刻計算。

**Alternatives considered**:

- 更久：換日與進行中的事件會不準

### Decision: 可以快取的範圍

**Choice**: 排除清單：`/api/`、`/mcp`、`/login`、`/dashboard`（含語系前綴與 `.data`），以及帶有 `date` 參數的生日頁。其餘 GET 請求中，狀態為 200 且是 HTML、Markdown 或換頁資料的才存。

**Rationale**: 新頁面預設就有快取，不必另外登錄；含個人資料的只有生日頁。

**Alternatives considered**:

- 逐頁列出可快取的：容易漏掉新頁面

### Decision: 快取鍵

**Choice**: 建置編號、是否要 Markdown 與完整網址。

**Rationale**: 舊版 HTML 指向的檔案在部署後就不存在，不可跨版本使用。

**Alternatives considered**:

- 依 `Vary`：Cache API 不支援 `ignoreVary`，且 `Accept` 的寫法很多種

## Risks / Trade-offs

- [Risk] 來源暫時失敗的頁面被存入 → Mitigation: 最多 1 分鐘後就更新
- [Risk] 在 `workers.dev` 可能無效 → Mitigation: 部署後以 `Age` 標頭確認；無效時行為與現在相同

## Open Questions

（無）

## Deferred Findings

（無）
