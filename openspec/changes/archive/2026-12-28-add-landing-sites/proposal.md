# Proposal: add-landing-sites

## Why

站上有火星任務的時間與軌道，卻看不到人類到過哪裡。「阿波羅登月地點」「火星探測車在哪裡」是常被搜尋的問題，能轉動的月球與火星也是最直接的探索方式。

## What Changes

- 新增 `/moon-landings` 與 `/mars-landings`：可以拖曳轉動的 3D 月球與火星，標出所有成功軟著陸的地點，並畫出此刻真實的日照
- 選一個任務就轉到那裡，說明何時著陸、做了什麼、當地現在是白天還是黑夜
- 沒有 WebGL 或 JavaScript 時，以平面地圖與清單呈現相同內容
- 月相頁、火星頁與探測器頁加上連結

## Capabilities

### New Capabilities

- `landing-sites`: 月球與火星的登陸地點

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).{moon,mars}-landings`、`components/globe/**`、`lib/landings/**`、`lib/webgl`、語系檔、分享圖
- 靜態檔：月球與火星貼圖各一張（公眾領域，縮小並壓縮後各約 300 KB，只在這兩頁載入）
- 相依套件：無新增
