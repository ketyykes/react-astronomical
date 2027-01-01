## Why

銀河頁回答了什麼時候看得到，卻沒有一張銀河的畫面，訪客不知道要找的東西長什麼樣子、在天空的哪裡、有多大。

## What Changes

- 未來 12 個月的圖表之後加一段滿版的夜空：從所選城市、在那一晚銀河中心最高的時刻看出去的銀河，標出銀河中心。
- 特效開啟時可以拖曳轉頭；在圖表選別的夜晚時，改成那一晚的時刻。
- 特效關閉或不執行 JavaScript 時，是從台北看的靜態圖與說明。
- 其他內容不變。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `milky-way-guide`：新增抬頭看到的銀河。

## Impact

- 銀河用 NASA Deep Star Maps 2020 的 4K 原檔縮成 3072 像素，約 100 KB，只有特效開啟時下載；不新增套件。
- 轉頭與鏡頭的計算從極光頁移到 `lib/live-sky/`，兩頁共用。
