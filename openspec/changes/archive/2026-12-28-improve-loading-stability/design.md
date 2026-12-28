# Design: improve-loading-stability

## Context

- Cloudflare Workers 的靜態檔預設為 `max-age=0, must-revalidate`，可用 `public/_headers` 覆寫。
- 網頁字型 B612 只用於拉丁字母與數字；數字比系統字型寬約 17%，字母寬約 10%（粗體 2%）。

## Goals

- 回訪時不必重新確認未變更的檔案
- 換字與補資料都不讓正在閱讀的內容跳動

## Non-Goals

- 更換字型或移除網頁字型
- 圖片與分享圖的長期快取（檔名沒有雜湊）

## Decisions

### Decision: 以 size-adjust 對齊備用字型

**Choice**: 定義 `B612 Fallback`，來源為系統內建的無襯線字型，數字標點與字母分開設定 `size-adjust`；另以 `<link rel="preload">` 提前載入兩個字重。

**Rationale**: 不需新套件；數字與字母的寬度差距不同，分開才準。

**Alternatives considered**:

- `font-display: optional`：慢速網路首次造訪看不到品牌字型，數字也不等寬對齊

### Decision: 發射頁以視窗高度預留

**Choice**: 伺服器沒有資料且尚未確定拿不到時，內容區最小高度為一個視窗高，常見問題落在首屏之外；拿不到或沒有 JavaScript 時取消預留。

**Rationale**: 補上的內容長度不定，只要不推動看得見的區塊即可。

**Alternatives considered**:

- 畫出骨架：高度仍無法準確，也增加維護

## Risks / Trade-offs

- [Risk] 拿不到資料時取消預留會造成一次位移 → Mitigation: 少見，且比長期留白好

## Open Questions

（無）

## Deferred Findings

（無）
