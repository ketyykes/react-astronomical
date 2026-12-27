# Design: add-agent-experience

## Context

- 各頁面的答案都來自 `src/lib` 的伺服器端函式（今晚天空、日月食、流星雨、月相、合併天象、發射、探測器、火星、太空站），網頁 loader 直接呼叫它們。
- MCP 官方 TypeScript SDK 的 `@modelcontextprotocol/server`（2.x）提供 `createMcpHandler`，可在 Workers 每次請求建立一組無狀態的伺服器，並支援新舊兩版協定。
- WebMCP 為 W3C 社群草案。2026-12-27 查閱規格原始碼，現行介面為 `window.toolManager.registerTool()`，`description` 與 `inputSchema`、`outputSchema` 放在 `naturalLanguageProperties`；網路上常見的 `navigator.modelContext` 已不在規格中。Chrome 149、Edge 150 為來源試用階段。

## Goals

- 網頁、API、Markdown 與 MCP 四個出口的答案永遠一致
- 新增一種資料時只需登錄一次

## Non-Goals

- 需要登入、寫入或計費的 API
- 自建流量限制（交由平台處理）
- 語音助理等其他協定

## Decisions

### Decision: 以單一資源登錄表產生 API、OpenAPI 與 MCP 工具

**Choice**: `src/lib/agent/resources.server.ts` 定義陣列，每項含代稱、工具名稱、標題、說明、Zod 輸入結構、Zod 輸出結構、對應網頁路徑、來源與 `load(input)`。API 路由、`/openapi.json`、`/mcp` 都由它產生；Zod 4 內建的 `z.toJSONSchema()` 轉成文件需要的格式。

**Rationale**: 四個出口不會分歧，測試也能逐項走訪。

**Alternatives considered**:

- 各出口各自撰寫：重複且容易漏改
- 放到 Hono 後端：計算函式都在 `apps/web`，搬移範圍過大

### Decision: API 路由放在前端 Worker，並含版本號

**Choice**: `/api/v1/*` 資源路由（多段路徑也由它回應 JSON 404）；共用錯誤格式 `{ error: { code, message, details } }`；`Cache-Control: public, max-age=300`；`Access-Control-Allow-Origin: *`，並回應 `OPTIONS`。

**Rationale**: 同網域容易被引用；版本號讓日後可變更格式。

**Alternatives considered**:

- 不加版本號：對外介面無法安全演進

### Decision: Markdown 由已渲染的 HTML 轉換

**Choice**: 在 `entry.server.tsx` 判斷請求是否要 Markdown；是則等 HTML 全部渲染完，取出 `<main>`，移除 `[data-md-skip]`、`script`、`style`、`form`、`nav`、`svg`、`canvas`，以 `node-html-markdown` 轉換，前面加上標題、說明、取得時間與網址；網址保留城市與月份等參數、去掉 `format`，讓引用者打開後看到同一份內容。頁面 HTML 的 alternate 連結則由正式網址組成，不帶這些參數。`text/markdown` 需明確出現在 `Accept` 且權重不低於 `text/html`。

**Rationale**: 任何新頁面自動支援，內容不可能與網頁不同步。

**Alternatives considered**:

- 每頁手寫 Markdown：重複維護
- Cloudflare 的自動轉換功能：需要付費方案與自有網域，也無法在本機測試

### Decision: MCP 無狀態、只提供工具

**Choice**: `/mcp` 以 `createMcpHandler` 處理，同時支援 2025 與 2026-07-28 兩版協定，每次請求建立新的 `McpServer`；不限制 `Origin`，因為服務公開唯讀且不使用 cookie；工具標示 `readOnlyHint`，回傳 `content`（精簡 JSON 文字加引用網址）與 `structuredContent`。`GET` 與 `DELETE` 交由傳輸層回應。

**Rationale**: Workers 沒有跨請求的記憶體保證；資料都是唯讀查詢，不需要工作階段。

**Alternatives considered**:

- 有狀態工作階段（Durable Objects）：沒有需求

### Decision: WebMCP 採功能偵測與延遲註冊

**Choice**: 前端在 `window.toolManager`（最新規格）或 `document.modelContext`（Chrome 目前以旗標提供的介面）存在時才動態載入註冊模組，註冊物件同時帶兩種介面需要的欄位，向 `/openapi.json` 取得工具描述，執行時呼叫公開 API；以 `AbortSignal` 解除註冊。

**Rationale**: 不支援的瀏覽器零成本；工具描述不必打包進前端。

**Alternatives considered**:

- 使用 polyfill：官方說明仍需瀏覽器原生支援才能連到代理程式

## Risks / Trade-offs

- [Risk] WebMCP 規格仍在變動 → Mitigation: 隔離在單一模組，任何例外都吞下並不影響頁面
- [Risk] API 被大量呼叫 → Mitigation: 計算便宜、可快取；發射資料已有自己的快取
- [Risk] HTML 轉 Markdown 的雜訊（表格、圖說）→ Mitigation: 以端對端測試檢查主要頁面的句型、表格與孤立標籤，裝飾元素加 `data-md-skip`
- [Risk] SDK 增加伺服器套件大小 → Mitigation: 只在 `/mcp` 路由載入，量測套件大小

## Open Questions

（無）

## Deferred Findings

- §1 × §3（low，最終審查）：收到不認得的參數時，API 會列出可用名稱，MCP 只指出該參數；工具的輸入結構已列出所有參數，影響小。
