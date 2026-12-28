# Design: add-embed-widgets

## Context

- 月相圖（`components/moon-disc.tsx`）與接下來的天象（`upcoming-events.server.ts`、`locales/events.ts`）已經有了。
- 一般頁面會載入整個應用程式；小工具不能這樣。
- 本站沒有設定禁止嵌入的標頭。Worker 入口會快取公開頁面 10 分鐘。

## Goals

- 貼上就能用，不拖慢對方的網站

## Non-Goals

- 自訂顏色與字型
- 以 JavaScript 嵌入
- 統計使用次數

## Decisions

### Decision: 獨立的 HTML

**Choice**: 資源路由以 `renderToStaticMarkup` 輸出一份完整的 HTML，樣式寫在內部，沒有外部檔案與指令碼。字型使用系統字型。

**Rationale**: 最小、最快，也最不會與對方網站衝突。

**Alternatives considered**:

- 一般路由加上隱藏頁首頁尾：仍會載入約 300 KB 的程式

### Decision: 亮暗

**Choice**: 預設 `auto`，以 `prefers-color-scheme` 切換；配色與本站相同。

**Rationale**: 多數網站跟隨裝置設定。

**Alternatives considered**:

- 透明背景：無法保證文字對比

### Decision: 高度

**Choice**: iframe 使用固定的高度，內容在 200 到 600 像素寬都放得下；程式碼寫 `width="100%"` 與最大寬度。

**Rationale**: 沒有 JavaScript 就無法自動調整高度。

**Alternatives considered**:

- 自動高度：需要對方載入指令碼

### Decision: 收錄

**Choice**: 小工具加上 `noindex`，`/widgets` 說明頁才收錄。

**Rationale**: 避免內容很少的頁面出現在搜尋結果。

**Alternatives considered**:

- 以 robots.txt 阻擋：搜尋引擎就看不到 `noindex`

## Risks / Trade-offs

- [Risk] 對方網站的安全政策禁止 iframe → Mitigation: 說明頁註明
- [Risk] 大量嵌入增加請求 → Mitigation: 瀏覽器與伺服器都快取 10 分鐘

## Open Questions

（無）

## Deferred Findings

（無）
