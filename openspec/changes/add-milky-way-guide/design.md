# Design: add-milky-way-guide

## Context

- 伺服器每次請求的運算時間有限（10 毫秒），整年逐晚以天文函式庫搜尋日出、月出會超過。
- 站上已有城市時區、夜晚時段、月相與星圖的計算。

## Goals

- 一句話回答今晚；一張圖看完整年

## Non-Goals

- 天氣與光害地圖
- 拍照參數教學
- 冬季銀河；只在文字提到

## Decisions

### Decision: 判斷標準

**Choice**: 太陽低於地平線 18 度、銀河中心（人馬座 A*）高度至少 10 度、月亮在地平線下或亮面小於 15%。三者同時成立才算可看的時間，標準寫在頁面上。

**Rationale**: 條件清楚，可以驗證，也符合一般觀星的說法。

**Alternatives considered**:

- 給一個分數：看不出原因

### Decision: 整年以簡化公式計算

**Choice**: 太陽與月亮位置使用低精度公式（誤差約 0.3 度內），逐晚求出交集；今晚的答案與選定的一晚也用同一套，和天文函式庫比對誤差在幾分鐘內。

**Rationale**: 觀星不需要秒級精度，整年可在 2 毫秒內算完，前後答案也不會互相矛盾。

**Alternatives considered**:

- 事先算好所有城市的整年資料：檔案大，且每年要更新

### Decision: 圖形

**Choice**: 橫軸是日期、縱軸是當晚的時刻，畫出全黑的範圍、銀河中心在天上的範圍與有月光的部分，重疊處就是可以看的時間。

**Rationale**: 一眼看出季節、每天提早的時刻與月光的週期，比長條圖多說明「為什麼」。

**Alternatives considered**:

- 月曆格子：看不出時段

## Risks / Trade-offs

- [Risk] 城市裡看不到銀河 → Mitigation: 開頭就說明要到沒有光害的地方
- [Risk] 圖不容易懂 → Mitigation: 直接在圖上標示，並提供逐月文字

## Open Questions

（無）

## Deferred Findings

（無）
