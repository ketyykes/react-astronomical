# Proposal: add-eclipse-map

## Why

要看日全食，最重要的問題是「站在哪裡才看得到、有多久」。日食專頁只回答清單上的城市，沒有全食帶的地圖，也查不到其他地點。

## What Changes

- 日食專頁加上地球圖，畫出全食帶或環食帶、看得到偏食的範圍，以及最長的地點
- 可以播放月影掃過地球的過程
- 點地圖上任何一處，得到那裡看到的類型、遮住多少、開始與結束時間、全食多久
- 日月食 API 的每一筆多一個 `pathRegions` 欄位，列出全食帶或環食帶經過的地區
- 整年天象的日環食長度改用整條路徑的最大值，和專頁一致

## Capabilities

### New Capabilities

- `eclipse-map`: 日食的路徑地圖與任意地點查詢

### Modified Capabilities

- `public-api`: 日月食端點多列出路徑經過的地區

## Impact

- 程式碼：`lib/eclipse-map/**`、產生路徑資料的腳本、日食專頁、整年天象、日月食 API、語系檔
- 公開 API：日月食端點新增 `pathRegions`，既有欄位不變；MCP 與 OpenAPI 文件一併更新
- 相依套件：無新增
