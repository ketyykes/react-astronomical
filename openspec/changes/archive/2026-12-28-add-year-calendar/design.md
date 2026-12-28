# Design: add-year-calendar

## Context

- `getUpcomingEvents(from, city, { until })` 已能算出一段期間內當地看得到的天象；整年約 20 到 90 毫秒。行星天象資料到 2035 年，日月食資料為 2026 到 2050 年。
- 它不含當地看不到的日月食、水星與金星大距以及四季。`/meteor-showers` 有月光影響，`/moon` 有各月月相。

## Goals

- 一頁看完一年，三十秒內找到值得記下來的日子

## Non-Goals

- 各地的日月食細節，那是專頁的內容
- 讓訪客自訂要顯示的項目
- 新的 API；代理可用既有工具或本頁的 Markdown 版本

## Decisions

### Decision: 重點的挑選

**Choice**: 依固定規則挑選，最多六項：當地看得到的日食與本影月食、全世界的日全食與日環食、理想條件每小時 50 顆以上且月光影響不嚴重的流星雨、火星衝、相距 1 度以內的行星相合、年度最近的滿月。

**Rationale**: 規則清楚，每年都能自動產生，不需要人工撰寫。

**Alternatives considered**:

- 人工撰寫每年重點：需要維護，也容易寫錯

### Decision: 最大的滿月

**Choice**: 列出這一年離地球最近的滿月與距離，不使用「超級月亮」的各種定義；常見說法放在說明中。

**Rationale**: 超級月亮沒有統一定義。

**Alternatives considered**:

- 列出所有超級月亮：不同來源的次數不同

### Decision: 四季

**Choice**: 使用北半球的名稱（春分、夏至、秋分、冬至）；所選城市在南半球時註明季節相反。

**Rationale**: 中文名稱固定對應太陽的位置。

**Alternatives considered**:

- 依半球更換名稱：雪梨的「夏至」會與節氣日期不同，容易混淆

### Decision: 列印

**Choice**: 以列印樣式隱藏導覽、頁尾與控制項。

**Rationale**: 年曆常被印出來貼在牆上或給學生使用。

**Alternatives considered**:

- 產生 PDF：多一個相依套件

## Risks / Trade-offs

- [Risk] 網站地圖增加 20 個網址，內容相近 → Mitigation: 每年的資料、標題與重點都不同
- [Risk] 計算時間較長 → Mitigation: 測量各年與各城市，必要時共用不受城市影響的部分

## Open Questions

（無）

## Deferred Findings

（無）
