# Design: add-mars-guide

## Context

- `astronomy-engine` 可算出火星位置、亮度與衝；探針算出的下一次火星衝為 2027-02-19 15:44 UTC、距離 1.014 億公里。
- 以「火星領先地球約 44 度」判定的霍曼窗口為 2029-01、2031-02、2033-03；實際任務因軌道偏心與傾角，常落在前後數週（例如 2026 年窗口集中在 11 至 12 月）。
- `add-eclipse-guide` 已有「伺服器取樣、前端內插、滑桿操作」的模式可沿用。

## Goals

- 讓「上火星」變成可以自己操作的數字
- 理想化計算與事實分得清楚

## Non-Goals

- 火星任務新聞與各公司時程（變動快，容易過時）
- 精確的軌道轉移最佳化（蘭伯特問題）
- 火星表面地圖

## Decisions

### Decision: 發射窗口用日心黃經差搜尋

**Choice**: 每日取樣火星與地球的日心黃經差，找出降到 44.3 度的日期；飛行時間以兩軌道半長軸的霍曼轉移計算（約 259 天）。頁面顯示「年月」而非日期。

**Rationale**: 足以說明 26 個月的節奏；只顯示到月份可避免假精確。

**Alternatives considered**:

- 內建已公布的窗口日期：需人工更新，且各任務不同

### Decision: 軌道圖由伺服器取樣

**Choice**: loader 輸出 3 年、每 5 天一筆的兩顆行星日心黃經與日距，前端依滑桿內插；軌道用一個公轉週期的取樣點畫成封閉路徑，太陽在焦點。距離由內插座標計算。

**Rationale**: 前端不需天文套件；橢圓形狀自然正確。

**Alternatives considered**:

- 圓形軌道示意：會讓每次衝的距離差異（5600 萬至 1 億公里）無法理解

### Decision: 計算機只在瀏覽器內執行

**Choice**: React Hook Form 加 Zod；結果即時計算、不寫入網址、不送出。重力比 0.379、火星年 686.98 日。純函式放 `src/lib/mars-units.ts`。

**Rationale**: 體重與生日屬個人資料，不該出現在網址或伺服器紀錄；符合專案表單規範。

**Alternatives considered**:

- 放進網址可分享：會洩漏個人資料

### Decision: 協調火星時採用 Allison 與 McEwen 公式

**Choice**: 以儒略日（地球時）計算火星太陽日數，`MTC = 24h ×（火星太陽日數 mod 1）`；每 500 毫秒更新，報讀器取得的是載入時的靜態文字。

**Rationale**: NASA GISS Mars24 使用同一公式，可用已知時刻驗證。

**Alternatives considered**:

- 顯示特定探測車的當地時間：需要各車經度，且任務狀態會變

## Risks / Trade-offs

- [Risk] 窗口估計與新聞報導不同 → Mitigation: 明確標示理想估計與可能差異
- [Risk] 難題問答引用的數據過時 → Mitigation: 只用已發表的量測值並附來源
- [Risk] 日期輸入在不同瀏覽器表現不一 → Mitigation: 使用原生 `type="date"` 並以 Zod 驗證

## Open Questions

（無）

## Deferred Findings
