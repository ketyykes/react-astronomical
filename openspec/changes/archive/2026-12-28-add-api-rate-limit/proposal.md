# Proposal: add-api-rate-limit

## Why

公開 API 與 MCP 免金鑰、允許跨網域，任何人都能大量呼叫。每次請求都會計算天文資料，濫用會吃掉 Cloudflare 的用量，也可能連帶影響網頁訪客。

## What Changes

- `/api/v1/*` 與 `/mcp` 依訪客 IP 限制每分鐘 60 次，兩者合併計算
- 超過時回 429，附 `Retry-After` 與可讀的說明，允許跨網域讀取
- 沒有限流服務（本機、e2e）或服務出錯時直接放行
- OpenAPI、開發者頁、`llms.txt` 與 MCP 說明都寫明限制

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `public-api`: 流量限制與 429 回應
- `mcp-server`: 流量限制與用戶端看得懂的錯誤

## Impact

- 程式碼：`apps/web/workers/app.ts`、`routes/api.v1.$.ts`、`routes/mcp.ts`、`apps/web/src/lib/agent/**`、開發者頁文字
- 部署設定：`packages/infra/alchemy.run.ts` 為網站 Worker 加入 Rate Limiting binding（使用者已授權）
- 相依套件：無新增
- 隱私：IP 只作為計數的鍵交給 Cloudflare，本站的程式不記錄也不儲存
- 不影響：網頁、`llms.txt`、`openapi.json`、行事曆、登入、dashboard 與後端 API
