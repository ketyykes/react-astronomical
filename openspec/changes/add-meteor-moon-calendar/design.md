# Design: add-meteor-moon-calendar

## Context

- 依賴 `add-site-foundation`（觀測夜、月相計算、設計權杖）與 `add-eclipse-guide`（日月食資料、共用城市選單、主導覽、動態頁面 sitemap）。
- 探針結果：以太陽黃經加歲差換算，2024 年象限儀座、英仙座、雙子座的極大時刻與 IMO 預報相符；一個月 31 天的月相計算約 2 毫秒，31 天的月出月落約 28 毫秒。

## Goals

- 回答「我這裡幾點看、大約幾顆」，而不只是極大日期
- 讓訪客有理由回來：首頁預告與可訂閱的行事曆

## Non-Goals

- 光害地圖、天氣預報、推播通知
- 小型流星雨與突發流星雨
- 月曆中每一天的月出月落（計算量過高）

## Decisions

### Decision: 流星雨參數寫在程式碼中，極大時刻以太陽黃經計算

**Choice**: `meteor-showers.ts` 列出 13 場主要流星雨：代稱、IAU 代碼、極大黃經、活動起訖（月-日）、ZHR、群體指數 r、速度、輻射點 J2000 座標、母天體。極大時刻用 `SearchSunLongitude`，目標黃經加上自 J2000 起的總歲差（每世紀 1.396971 度）。ZHR 會變動者取代表值並保留範圍。

**Rationale**: IMO 的黃經以 J2000 表示，函式庫使用當日春分點，不換算會差約 9 小時；用黃經計算則不需每年更新。

**Alternatives considered**:

- 逐年寫死日期：每年都要維護
- 執行時抓 IMO：沒有 API，且多一個故障點

### Decision: 每小時預估流星數採用標準 ZHR 公式

**Choice**: `ZHR × sin(輻射點仰角) ÷ r^(6.5 − 極限星等) × 活動衰減`。極限星等基準 6.5；太陽在 −18 度以上時依仰角遞減；月球在地平線上時依照亮比例與仰角遞減，滿月高掛約降到 3.5 至 4 等。活動衰減為 `10^(−B·|Δλ|)`，B 依各流星雨，缺值取 0.2。結果取整數並標示「理想暗空估計」。

**Rationale**: 公式是業餘觀測界通用的定義，可以同時表現仰角、月光與時間三個因素。

**Alternatives considered**:

- 只給「佳／普通／差」：缺少可比較的數字；保留為輔助文字

### Decision: 圖表用伺服器輸出的 SVG 長條圖

**Choice**: 專頁以單一數列的長條圖呈現當夜每小時預估值，並附同資料的表格（預設收合於 `<details>`）；最佳時段以主色標示，其餘用次要色，並直接標出最高值。

**Rationale**: 單一數列不需要圖例與圖表套件；表格提供等價文字資料。

**Alternatives considered**:

- 圖表套件：增加前端體積，且無法在無 JavaScript 時顯示

### Decision: 月面圖形以相位角計算明暗界線

**Choice**: `MoonDisc` 元件用一條半圓弧加一條半橢圓弧畫出亮面，南半球城市旋轉 180 度。首頁與月曆共用。

**Rationale**: 任何相位都精確，可跟著主題變色，不需要 30 張圖片。

**Alternatives considered**:

- 月相 emoji：只有 8 種，且各平台外觀不同

### Decision: 天象時間表為單一來源

**Choice**: `upcoming-events.server.ts` 匯出 `getUpcomingEvents(from, city, options)`，回傳 `{ id, type, time, path, params }`；首頁與 `/calendar.ics` 都由它產生，文字由語系檔組合。

**Rationale**: 避免兩處對「看得到」的判定不一致。

**Alternatives considered**:

- 各自查詢：規則會分歧

### Decision: 行事曆用全天以外的定時事件

**Choice**: 日月食以可見起訖為事件時間；流星雨以最佳觀賞時段為事件時間；滿月與火星衝以最近一夜的天黑到天亮為區間，行事曆中只取天黑後 3 小時。UID 為 `<id>-<city>@skywell`（流星雨與年份組合）。不寫 `METHOD`，`DTSTAMP` 使用固定的內容修訂時間，文案或演算法改變時才更新，讓相同內容產生相同輸出且符合 RFC 5545。時間一律 UTC。同城市、同語系、同一天的結果保留在記憶體重用，因為計算一整年約需 20 毫秒。

**Rationale**: 使用者關心的是「幾點出門看」；滿月時刻可能在白天，當晚仍值得看。

**Alternatives considered**:

- 全天事件：看不出時段
- `DTSTAMP` 用事件時間：不符合規範，部分用戶端會誤判新舊

## Risks / Trade-offs

- [Risk] 預估流星數被當成保證 → Mitigation: 標示估計條件，並說明市區只看得到其中一小部分
- [Risk] ZHR 每年變動（例如象限儀座、天龍座）→ Mitigation: 顯示範圍並註明變動大
- [Risk] 首頁多算一份時間表增加 CPU → Mitigation: 只計算到湊滿 5 項為止
- [Risk] 部分行事曆軟體不更新訂閱 → Mitigation: 提供 `REFRESH-INTERVAL` 與一次涵蓋一年

## Open Questions

（無）

## Deferred Findings

- §2.4／§3.2（low，最終審查）：`moon-faq.tsx`、`meteor-faq.tsx` 的版面與其他頁的常見問題元件重複（全站 6 份），待各頁完成後以獨立重構抽成共用元件。
