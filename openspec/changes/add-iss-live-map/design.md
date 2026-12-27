# Design: add-iss-live-map

## Context

- `iss-orbit.server.ts` 提供驗證過的軌道根數，`iss-passes.server.ts` 以 `satellite.js` 計算並判定陽光照射，都只在伺服器端執行。
- 火星軌道圖已有「伺服器預先取樣、瀏覽器內插」的作法，前端不需載入天文套件。
- Natural Earth 1:110m 陸地外框為公共領域；簡化到 720×360 整數座標約 8.5 KB（gzip 約 3.2 KB），台灣仍看得到。

## Goals

- 不看地圖也能知道太空站現在在哪裡
- 開著頁面就看得到它移動，而且不依賴外部即時服務

## Non-Goals

- 3D 地球、可縮放的地圖
- 太空站上的人員名單（免費來源由個人手動維護，正確性無法保證）
- 其他衛星

## Decisions

### Decision: 伺服器取樣一段軌跡，瀏覽器內插

**Choice**: loader 回傳載入時刻前 93 分鐘到後 186 分鐘、每 60 秒一點的地心地固座標與高度；瀏覽器以相鄰兩點在球面上內插目前位置。軌跡剩不到一圈時以 `useRevalidator` 重新取得，失敗時保留頁面並拉長間隔重試。網頁回應一律標示 `Cache-Control: no-store`，按上一頁時才不會把舊頁面當成現在；這也適用於其他即時頁面。

**Rationale**: 60 秒間隔的球面內插誤差約 1 公里以內；前端不必載入 `satellite.js`，也不必呼叫有流量限制的外部服務。

**Alternatives considered**:

- 前端直接呼叫 `api.wheretheiss.at`：每秒一次會受限流影響，也洩漏訪客位址給第三方
- 前端執行 SGP4：多下載約 70 KB

### Decision: 所在地區以粗略的區域表判定

**Choice**: 以 Natural Earth 國界與海域資料離線產生 2 度網格的地區代碼表（國家以 ISO 代碼，海洋以自訂代碼），存成精簡字串；名稱用 `Intl.DisplayNames` 取得國家的中英文名稱，海洋名稱放語系檔。台灣海峽兩格固定為海峽，不被沿岸陸地或南海蓋過；有主權爭議的地方（克里米亞、西撒哈拉、地中海東岸）只用地理名稱。

**Rationale**: 查表即可，不必在瀏覽器做多邊形判定；2 度約 220 公里，相對於太空站每秒移動 7.7 公里已足夠回答「在哪裡上空」。

**Alternatives considered**:

- 反向地理編碼服務：需要外部呼叫與金鑰
- 只顯示經緯度：多數人看不懂

### Decision: 地圖為 SVG，由伺服器輸出

**Choice**: 720×360 的等距圓柱投影；陸地外框為靜態檔案內的單一路徑；晝夜分界由太陽直射點計算成多邊形，載入後每分鐘更新。過去軌跡用細虛線、未來用實線，太空站以圓點與光暈環標示。

**Rationale**: 沿用全站的細線語彙，亮暗主題自動套用；沒有 JavaScript 也看得到載入當下的位置。

**Alternatives considered**:

- Canvas 或地圖函式庫：體積大且無法由伺服器輸出

### Decision: 放在 `/iss` 頁內，不另開頁面

**Choice**: 位於過境預報之後的區塊，錨點 `#now`；開頭句維持回答「下一次什麼時候看得到」。

**Rationale**: 兩個問題的訪客相同，合併可集中搜尋權重，也不再增加導覽項目。

**Alternatives considered**:

- 獨立的 `/iss/live`：內容單薄

## Risks / Trade-offs

- [Risk] 太空站調整軌道後位置有誤差 → Mitigation: 沿用軌道資料時間的說明；一天內誤差通常在數十公里內
- [Risk] HTML 體積增加 → Mitigation: 外框 9 KB、軌跡以精簡數字陣列輸出；整頁 gzip 後不超過 40 KB
- [Risk] 國界爭議 → Mitigation: 地圖只畫陸地外框、不畫國界；地區名稱只作概略描述

## Open Questions

（無）

## Deferred Findings

- 既有問題（low，最終審查）：過境星圖箭頭的旋轉角度在伺服器與瀏覽器末位不同，開發模式會有 hydration 屬性警告，不影響畫面。
