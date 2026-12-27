# Proposal: add-relativity-lab

## Why

蟲洞與時間膨脹是最能引起好奇心、也最容易被分享的主題，但多數內容只有文字與示意圖。本站可以讓人真的「飛向蟲洞」，看見依廣義相對論計算出的光線彎曲，並親手算出《星際效應》式的時間差。

## What Changes

- 新增蟲洞頁 `/wormhole`：以 Ellis 蟲洞度規計算的即時互動畫面，可調整距離、環顧四周、穿越到另一端
- 新增時間膨脹頁 `/time-dilation`：分別計算高速飛行與靠近黑洞時，兩地經過的時間差
- 蟲洞頁區分「已證實」與「仍是假設」；時間膨脹頁說明已被實驗證實
- 新增索引頁 `/lab`，主導覽新增「宇宙實驗室」

## Capabilities

### New Capabilities

- `wormhole-lab`: 蟲洞互動畫面與說明
- `time-dilation-lab`: 時間膨脹計算機與說明

### Modified Capabilities

（無）

## Impact

- 程式碼：`apps/web` 的路由、語系檔、`src/lib/physics`、導覽與公開頁面清單
- 瀏覽器能力：蟲洞畫面需要 WebGL 2，不支援時顯示靜態圖
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
