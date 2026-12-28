# Proposal: add-constellation-guide

## Why

「獵戶座怎麼找」「天蠍座什麼時候看得到」是長年穩定的搜尋題目。首頁星圖標了星座名稱，點了卻沒有下文；訪客認得形狀之後，下一步就是想知道什麼時候、往哪裡看。

## What Changes

- 新增 `/constellations`：依「今晚看得到」與季節列出 88 個星座
- 每個星座一頁 `/constellations/{id}`：放大的星圖、怎麼找、最適合的月份、今晚幾點在哪個方向、主要亮星
- 首頁星圖的星座名稱可以點進對應頁面
- 公開 API 與 MCP 提供相同的資料

## Capabilities

### New Capabilities

- `constellation-guide`: 星座列表、單一星座頁與可見時間計算

### Modified Capabilities

- `tonight-sky`: 星圖上的星座名稱連到星座頁

## Impact

- 程式碼：`apps/web/src/routes/($lang).constellations._index/`、`($lang).constellations.$id/`、`apps/web/src/lib/astronomy/constellations*`、產生資料的腳本、共用星圖元件、資源登錄表、頁面清單、sitemap、分享圖
- 資料：d3-celestial（BSD-3-Clause）的星座連線、邊界與名稱；HYG 4.1（CC BY-SA 4.0）的恆星距離
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
