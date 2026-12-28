# Design: add-asteroid-approaches

## Context

- 來源回傳名稱、時刻、距離（天文單位，含最小與最大）、速度、時刻的不確定度與絕對星等；沒有直徑。60 天、10 個月球距離約 10 到 20 筆。
- 已有 `fetchSource()`、`createCachedLoader()` 與測試用的假來源伺服器。
- JPL 的條款：一次一個請求、快取、標示聯絡方式、不可從網頁直接呼叫、檢查版本欄位。

## Goals

- 三秒內知道下一顆多近、危不危險

## Non-Goals

- 撞擊機率計算、軌道動畫
- 搜尋所有小行星
- 通知

## Decisions

### Decision: 圖

**Choice**: 橫向的距離軸，地球在左、月球在 1 倍處，小行星依最近距離排列，點的大小分幾級表示估計直徑。採用平方根或對數刻度並直接標示刻度。

**Rationale**: 月球距離是大家有感覺的尺度；線性刻度會讓最近的幾顆擠在一起。

**Alternatives considered**:

- 三維軌道：看不出遠近

### Decision: 阿波菲斯寫成固定內容

**Choice**: 時刻與距離在開發時由來源取得並核對後寫在語系檔，不隨每次請求查詢。

**Rationale**: 已經非常確定，也不必每次多一個請求。

**Alternatives considered**:

- 每次查詢：違反節制請求的條款

## Risks / Trade-offs

- [Risk] 標題引起恐慌 → Mitigation: 開頭就說明不會撞上，語氣平實
- [Risk] Workers 共用 IP 被來源限流 → Mitigation: 記憶體與邊緣快取 12 小時、失敗沿用舊資料、頁面照常顯示

## Open Questions

（無）

## Deferred Findings

（無）
