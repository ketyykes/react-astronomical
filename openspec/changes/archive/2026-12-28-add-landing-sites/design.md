# Design: add-landing-sites

## Context

- 已有自製的 WebGL 工具（`lib/webgl`、`components/live-figure.tsx`）與「不支援時顯示靜態圖」的作法，沒有使用 3D 函式庫。
- 影像：月球為 NASA SVS CGI Moon Kit 4720（LRO），火星為 USGS Viking Colorized Global Mosaic（MDIM 2.1），皆為公眾領域、等距圓柱投影。
- 座標：阿波羅取自 NSSDCA 的 Apollo Landing Site Coordinates，其他取自 NSSDCA 任務頁，並與第二個來源核對。

## Goals

- 一打開就想轉一轉，並找得到自己知道的任務

## Non-Goals

- 地形起伏、放大到看得見登陸艇
- 墜毀、撞擊與軌道任務
- 探測車的行走路線
- 其他天體

## Decisions

### Decision: 自行繪製球體

**Choice**: 以一個全螢幕四邊形在片段著色器算出球面與貼圖座標，標記為疊在上面的 HTML 按鈕，由 JavaScript 依角度定位。

**Rationale**: 沿用既有工具，不必加入數百 KB 的 3D 函式庫；標記是真正的按鈕，鍵盤與報讀器可用。

**Alternatives considered**:

- three.js：功能過多，下載量大

### Decision: 貼圖大小

**Choice**: 2048 × 1024 的 WebP，只在球體進入畫面時載入。載入前先顯示平面地圖。

**Rationale**: 手機上球體約 360 像素寬，這個解析度足夠；檔案約 300 KB。

**Alternatives considered**:

- 4096：約四倍大小，差異只在放大時可見

### Decision: 日照

**Choice**: 太陽直射點由伺服器以 astronomy-engine 的自轉軸資料計算，黑夜側保留約三成亮度。

**Rationale**: 顯示真實狀態，又不妨礙看清地點。

**Alternatives considered**:

- 固定打光：看不出此刻的狀態

### Decision: 收錄範圍

**Choice**: 只收錄軟著陸，包含著陸後傾倒或很快失聯者，並標明；以資料檔記錄，註明資料日期。

**Rationale**: 範圍清楚，可以驗證。

**Alternatives considered**:

- 收錄所有撞擊：數量多，且多半沒有確切座標

## Risks / Trade-offs

- [Risk] 有新任務著陸時資料會過期 → Mitigation: 頁面註明資料日期，新增只需改一個檔案
- [Risk] 座標系統不同造成偏差 → Mitigation: 誤差在 0.1 度內，在這個比例看不出來；阿波羅採用 LRO 影像的結果

## Open Questions

（無）

## Deferred Findings

（無）
