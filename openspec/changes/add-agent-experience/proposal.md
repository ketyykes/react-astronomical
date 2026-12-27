# Proposal: add-agent-experience

## Why

越來越多人透過 AI 助理問「今晚看得到什麼」。研究顯示 `llms.txt` 幾乎沒有爬蟲請求，真正有用的是可直接擷取的內容與可呼叫的工具。本站的答案都由計算得來，正好適合讓代理程式直接取用，並在回答中引用本站。

## What Changes

- 新增公開唯讀 JSON API `/api/v1/*`，涵蓋今晚天空、日月食、流星雨、月相、合併天象、發射、探測器、火星與太空站過境，並附 OpenAPI 文件
- 每個公開頁面都能以 Markdown 取得：請求標頭 `Accept: text/markdown` 或網址參數 `format=md`
- 新增 MCP 伺服器 `/mcp`，提供相同資料的工具
- 支援的瀏覽器中，以 WebMCP 註冊相同工具
- 新增開發者與代理程式說明頁 `/developers`，說明 API、Markdown、MCP 與行事曆訂閱的用法，並在 `llms.txt` 列出上述入口

## Capabilities

### New Capabilities

- `public-api`: 公開 JSON API、OpenAPI 文件與說明頁
- `markdown-pages`: 頁面的 Markdown 版本
- `mcp-server`: MCP 伺服器與瀏覽器端 WebMCP 工具

### Modified Capabilities

- `search-discovery`: `llms.txt` 需列出 API、Markdown 與 MCP 入口

## Impact

- 程式碼：`apps/web` 的資源路由、`entry.server.tsx`、語系檔、`src/lib`
- 相依套件：`@modelcontextprotocol/server`、`node-html-markdown`（只在伺服器端）；`@modelcontextprotocol/client`（只供端對端測試）
- 對外介面：新增公開端點，之後變更需維持相容
- 不影響：登入、dashboard、後端 API 與部署設定
