# Proposal: add-eclipse-map

## Why

要看日全食，最重要的問題是「站在哪裡才看得到、有多久」。日食專頁只回答清單上的城市，沒有全食帶的地圖，也查不到其他地點。

## What Changes

- 日食專頁加上地球圖，畫出全食帶或環食帶、看得到偏食的範圍，以及最長的地點
- 可以播放月影掃過地球的過程
- 點地圖上任何一處，得到那裡看到的類型、遮住多少、開始與結束時間、全食多久

## Capabilities

### New Capabilities

- `eclipse-map`: 日食的路徑地圖與任意地點查詢

### Modified Capabilities

（無）

## Impact

- 程式碼：`lib/eclipse-map/**`、產生路徑資料的腳本、日食專頁、語系檔
- 日食資料的 API 不變
- 相依套件：無新增
