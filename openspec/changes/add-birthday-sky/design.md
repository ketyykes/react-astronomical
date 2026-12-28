# Design: add-birthday-sky

## Context

- 已有可重用的計算：`getSkyChartAt()`、`getTonight()`、`getMoonState()`、城市與時區格式化。
- `astronomy-engine` 的 `Constellation()` 依 IAU 邊界判斷星座，日期遠超過 1900 年也準確。
- 主導覽已達 10 項，不再增加；實驗室頁是這類互動內容的入口。

## Goals

- 十秒內得到一個和自己有關、想傳給朋友的結果
- 計算都在伺服器，網址就是結果，爬蟲與代理讀得到

## Non-Goals

- 出生時刻與任意座標（以城市清單為準）
- 儲存生日、帳號整合
- 即時產生個人化分享圖

## Decisions

### Decision: 以網址參數查詢

**Choice**: 表單以 GET 送出，沿用既有的 React Hook Form＋Zod；伺服器 loader 以同一份 Zod 規則驗證。沒有 JavaScript 時由瀏覽器原生送出。

**Rationale**: 可分享、可重整、代理可直接組網址，也符合專案的表單規範。

**Alternatives considered**:

- 在瀏覽器計算、日期放在 `#` 之後：需要多下載天文函式庫，代理與沒有 JavaScript 的人用不到

### Decision: 恆星距離採用精選清單

**Choice**: 從 HYG 4.1（依巴谷衛星視差）挑選視星等 4 以下、有通用中文名稱的恆星，約 40 顆，涵蓋 4 到 125 光年；存成小型常數表，頁面標示來源與 CC BY-SA 4.0 授權。

**Rationale**: 只需要「最接近年齡的一顆」，不必帶整份目錄；有名字的亮星才找得到、記得住。

**Alternatives considered**:

- 即時查詢 SIMBAD：多一個會失效的外部來源

### Decision: 「行星年」採恆星週期

**Choice**: 公轉週期用 NASA 行星資料表的恆星週期；下一次生日 = 出生日 +（已滿歲數＋1）× 週期，進位到整天，當天的年齡剛好滿歲。

**Rationale**: 定義單純，與常見的計算器一致。

**Alternatives considered**:

- 以真實軌道位置計算：受攝動影響，差異小於顯示精度

### Decision: 出生時刻以當地中午計算

**Choice**: 年齡與天數以所選城市的日期差計算；太陽位置取當地中午。

**Rationale**: 沒有詢問出生時刻，取一天的中間誤差最小。

**Alternatives considered**:

- 取午夜：太陽跨越星座當天較容易判錯

## Risks / Trade-offs

- [Risk] 生日屬個人資料，會出現在網址 → Mitigation: 分享按鈕旁說明；結果頁 `noindex`；不寫入資料庫
- [Risk] 「生日星」距離有誤差，不會剛好等於年齡 → Mitigation: 用「大約」，並說明距離是測量值
- [Risk] 1900 年代的時區規則複雜 → Mitigation: 使用 IANA 資料，測試涵蓋台灣日光節約時間期間

## Open Questions

（無）

## Deferred Findings

（無）
