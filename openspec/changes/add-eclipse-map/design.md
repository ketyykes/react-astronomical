# Design: add-eclipse-map

## Context

- 日食目錄由腳本預先算出（到 2050 年），採用 NASA 的日月半徑，持續時間與 NASA 相差 1 秒內。伺服器每次請求的運算時間有限（10 毫秒）。
- 站上已有海岸線資料（極光地圖）與球體投影的工具。
- `astronomy-engine` 只在伺服器使用。

## Goals

- 一眼看出要去哪裡看；任何地點都查得到

## Non-Goals

- 街道地圖、地形與天氣
- 月食的可見範圍圖
- 月球邊緣起伏造成的修正（在帶的邊緣會差幾公里，頁面註明）

## Decisions

### Decision: 貝塞耳要素

**Choice**: 腳本為每次日食算出貝塞耳要素的多項式係數、中心線與南北界線，存成資料檔；瀏覽器以係數計算任意時刻的月影與任意地點的情形。

**Rationale**: 這是日食計算的標準方法，每次日食只要約 30 個數字；不需要在瀏覽器載入天文函式庫，也不增加伺服器負擔。

**Alternatives considered**:

- 每次點選都問伺服器：慢，也會用掉運算時間
- 直接使用 NASA 的要素檔：要逐頁抓取，且和站內其他數字的來源不同；只拿來核對

### Decision: 投影

**Choice**: 正射投影的地球，正中央是食甚所在位置，以 SVG 在伺服器畫出；可以切換放大。

**Rationale**: 路徑集中在朝向太陽的一面，不會被地圖邊緣切斷，極區也不變形；沒有 JavaScript 也看得到。

**Alternatives considered**:

- 長方形世界地圖：極區嚴重變形，跨越換日線會斷開
- WebGL 球體：成本高，也不需要轉動

### Decision: 地區說明

**Choice**: 有全食帶或環食帶的日食以人工核對的一句話列出經過的主要國家或海域。

**Rationale**: 訪客搜尋的是「哪些國家看得到」，也讓代理能回答。

**Alternatives considered**:

- 自動判斷國界：需要額外的國界資料

## Risks / Trade-offs

- [Risk] 自轉速度的預測（ΔT）在 2050 年差幾秒 → Mitigation: 與站內現有計算用同一個值，頁面不宣稱公尺級精度
- [Risk] 專頁已有食相模擬，內容變多 → Mitigation: 地圖放在回答之後，兩個時間軸各自標示清楚

## Open Questions

（無）

## Deferred Findings

（無）
