# Proposal: add-iss-live-map

## Why

「太空站現在在哪裡」是即時追蹤網站最主要的搜尋題目，也最能讓人停留在頁面上看它移動。`/iss` 目前只回答什麼時候看得到，沒有告訴訪客它此刻在哪裡。軌道資料與計算都已具備，加上一張世界地圖就能回答。

## What Changes

- `/iss` 新增「太空站現在在哪裡」：世界地圖標示目前位置、前後各一圈的軌跡與晝夜分界，每秒更新
- 以一句話說明此刻在哪個地區或海洋上空，並列出高度、速度、經緯度、與所選城市的距離，以及是否照得到陽光
- 公開 API 的太空站資料加入目前位置

## Capabilities

### New Capabilities

- `iss-live-map`: 太空站即時位置與地面軌跡

### Modified Capabilities

- `site-shell`: 網頁回應一律不快取，按上一頁時不會看到過期的即時資料

## Impact

- 程式碼：`apps/web` 的 `/iss` 頁、語系檔、`src/lib/astronomy`、`src/lib/agent`，以及簡化後的世界陸地外框資料
- 資料：Natural Earth 1:110m 陸地外框（公共領域），簡化後約 9 KB
- 相依套件：無新增；瀏覽器不直接呼叫外部服務
- 不影響：登入、dashboard、後端 API 與部署設定
