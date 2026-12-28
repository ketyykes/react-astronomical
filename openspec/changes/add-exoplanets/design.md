# Design: add-exoplanets

## Context

- NASA Exoplanet Archive 的 TAP 服務可直接查詢，`pscomppars` 表每顆行星一列，2026-12-28 有 6,488 列。約 9 成有接收到的星光。大小或質量缺一時，資料庫會以統計關係推估。
- 使用時需附上規定的致謝文字。
- 伺服器每次請求的 CPU 很有限，不可在請求時處理全部資料。

## Goals

- 一眼看出「我們已經找到這麼多」，並能找到自己有興趣的那顆

## Non-Goals

- 即時更新；以腳本產生，註明日期
- 適居指數或排名
- 候選行星與系統內的軌道圖

## Decisions

### Decision: 資料

**Choice**: 腳本把資料庫轉成兩份檔案：伺服器用的重點行星，以及瀏覽器用的全部行星（精簡的欄位陣列），後者放在 `public/`，圖進入畫面時才載入。

**Rationale**: HTML 小，伺服器不必處理大量資料。

**Alternatives considered**:

- 全部放進 HTML：增加約 100 KB
- 每次向 NASA 查詢：慢，也受對方服務影響

### Decision: 圖

**Choice**: 橫軸為接收到的星光（對數，熱的在左），縱軸為半徑（對數）；以 Canvas 畫點，標示與選取以 HTML 疊上。太陽系行星用不同形狀。

**Rationale**: 六千個 SVG 節點太慢；這兩軸最能和地球比較。

**Alternatives considered**:

- 質量對週期：學術上常用，一般人看不懂

### Decision: 可能有液態水的範圍

**Choice**: 以保守的星光範圍 0.2 到 1.8 倍標出一條淡色帶，文字寫「溫度可能適合液態水」，並說明還要看大氣。實際界線由實作者查證 Kopparapu 等人的研究後採用，並註明。

**Rationale**: 不使用「適居帶內就適合居住」的說法。

**Alternatives considered**:

- 依恆星溫度分別計算：在這張圖上無法用單一範圍表示

### Decision: 選取的行星

**Choice**: 重點行星由伺服器輸出，其他由瀏覽器載入資料後顯示；網址 `?planet=` 為名稱的代碼。伺服器不認得的代碼顯示預設行星，瀏覽器載入資料後再切換。

**Rationale**: 分享重點行星時，沒有 JavaScript 也正確。

**Alternatives considered**:

- 為六千顆各做一頁：內容單薄，不利搜尋引擎

## Risks / Trade-offs

- [Risk] 推估的大小被當成測量 → Mitigation: 資料中標記，說明時註明
- [Risk] 資料過期 → Mitigation: 註明日期，重新執行腳本即可更新

## Open Questions

（無）

## Deferred Findings

（無）
