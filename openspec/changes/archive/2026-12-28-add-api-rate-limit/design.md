# Design: add-api-rate-limit

## Context

- 網站 Worker 由 Alchemy 2.0.0-beta.88 部署，該版本提供 `Cloudflare.RateLimit`，可直接放在 `Website.Vite` 的 `env`。
- Cloudflare 的 Rate Limiting binding 只支援 10 或 60 秒的週期，只回傳是否超過，不提供剩餘時間。計數為每個機房各自的近似值，可能略超過上限才擋下。
- Cloudflare 文件不建議以 IP 為鍵，因為行動網路或公司可能多人共用。
- React Router 比對路徑時不分大小寫並會解碼。

## Goals

- 擋下單一來源的大量請求，一般使用者與代理不受影響
- 限流本身不可成為故障來源

## Non-Goals

- 精確計費等級的配額、金鑰或會員制度
- 防護分散式攻擊；這屬於 Cloudflare 的其他產品
- 限制網頁

## Decisions

### Decision: 以路由的 middleware 執行

**Choice**: Worker 入口把 binding 放進 React Router 的 context，`/api/v1/*` 與 `/mcp` 兩個路由各自掛上 middleware，在讀取資料前檢查。

**Rationale**: 由路由本身觸發，不論網址怎麼寫，只要會執行到 API 就會計數。

**Alternatives considered**:

- 在 Worker 入口比對網址：改變大小寫或以百分比編碼就能繞過

### Decision: 以 IP 為鍵，兩處共用

**Choice**: 鍵為 `CF-Connecting-IP`，API 與 MCP 使用同一個 binding。預覽版與正式區使用不同的 `namespaceId`。沒有這個標頭時放行。IPv6 以完整位址計算。

**Rationale**: API 沒有金鑰，IP 是唯一可用的識別；`namespaceId` 在帳號內共用計數，不分開的話兩個環境會互相影響。

**Alternatives considered**:

- 加入 API 金鑰：增加使用門檻，也需要儲存使用者資料

### Decision: 失敗時放行

**Choice**: 沒有 binding 時直接繼續；`limit()` 拋出錯誤時記錄錯誤（不含 IP）並繼續。

**Rationale**: 限流是保護措施，不應讓功能中斷。

**Alternatives considered**:

- 失敗時拒絕：限流服務異常時整個 API 停擺

### Decision: 429 的內容

**Choice**: `Retry-After` 固定為 60 秒。API 沿用 `{ error: { code, message, details } }`；MCP 使用協定規定的 JSON-RPC 錯誤，`error.data.code` 同為 `rate_limited`，訊息相同。

**Rationale**: binding 不提供剩餘時間，一個完整週期後一定可用。MCP 用戶端以 JSON-RPC 格式解析錯誤。

**Alternatives considered**:

- MCP 也回傳 API 的格式：不符合 JSON-RPC，部分用戶端無法解析

## Risks / Trade-offs

- [Risk] 共用 IP 的多人被一起限制 → Mitigation: 上限 60 次已遠高於一般使用；API 回應可快取 5 分鐘；訊息說明原因
- [Risk] IPv6 使用者通常有整個 /64，換位址就有新額度 → Mitigation: 依需求以 IP 計算，先不合併；出現濫用時再改以前 64 位元為鍵
- [Risk] 架在 Cloudflare Workers 上的代理連到本站時，IP 可能相同而共用額度 → Mitigation: 訊息說明原因與等待時間
- [Risk] Worker 預設的呼叫紀錄含請求標頭，Cloudflare 會保留 IP 最長 7 天；這在本次變更前就存在 → Mitigation: 開發者頁如實說明；要關閉需修改部署設定的 `observability`，不在這次授權範圍，由使用者決定
- [Risk] 計數為近似值 → Mitigation: 文件寫「約」，不承諾精確

## Open Questions

- 是否關閉網站 Worker 的呼叫紀錄（`invocationLogs`），讓 Cloudflare 也不保留 IP

## Deferred Findings

（無）
