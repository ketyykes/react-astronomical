# Design: add-share-images

## Context

- 公開頁面清單 `PUBLIC_PAGES` 是 sitemap 與 llms.txt 的唯一來源；日月食與流星雨另有專頁。
- 各頁已有可辨識的圖形（星圖、食相、月面、軌道圖、蟲洞、時鐘）。
- Facebook、LINE 與 X 都不保證支援 WebP 與 SVG 的分享圖。

## Goals

- 每個連結貼出去都有一張認得出主題的圖
- 新增頁面時若忘了產生分享圖，測試會失敗

## Non-Goals

- 依城市或日期即時產生的分享圖

## Decisions

### Decision: 以腳本產生靜態圖並提交

**Choice**: `scripts/generate-share-images.ts` 以 Playwright 開啟本機網站，取出各頁的圖形，套進統一版型（品牌、頁名、一句話、圖形）後截圖；統一輸出 JPEG，由高品質逐級降低直到符合大小上限。時間相關的圖形以固定時刻產生。

**Rationale**: Workers 免費方案的 CPU 時間不足以即時產生圖片；圖片內容不隨時間改變，靜態檔最省。

**Alternatives considered**:

- 在 Workers 以 WASM 即時產生：每張需數百毫秒 CPU
- 全站共用一張：分享時看不出是哪一頁

### Decision: 專頁沿用上層的圖

**Choice**: 日月食與流星雨專頁使用列表頁的分享圖；`buildMeta()` 由頁面路徑的第一段推得圖片，找不到時用首頁的圖。

**Rationale**: 60 多個專頁各兩個語系會多出上百張圖，效益不大。

**Alternatives considered**:

- 每個專頁一張：檔案過多

## Risks / Trade-offs

- [Risk] 頁面改名或改圖後分享圖過時 → Mitigation: 圖上只放頁名與一句話；腳本可重跑
- [Risk] 儲存庫變大 → Mitigation: 每張不超過 90 KB，總計約 2 MB 以內

## Open Questions

（無）

## Deferred Findings

（無）
