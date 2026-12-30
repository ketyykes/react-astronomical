# Proposal: add-sky-at-time

## Why

星圖只有首頁一張，畫的是現在或今晚天剛黑的時候，不能換時刻；行星頁也只有今晚。使用者想知道的常常是「週末晚上九點看得到什麼」「半夜那顆很亮的是什麼」，站上回答不了。整站設計評論也把這件事列為彈性不足的主因（F3）。

同類網站都能選日期與時刻，例如 [timeanddate](https://www.timeanddate.com/astronomy/night/)、[Sky & Telescope](https://skyandtelescope.org/interactive-sky-chart/) 與 [Stellarium Web](https://stellarium-web.org/)。theskylive.com 在 2026 年 11 月約有 223 萬次造訪（[Semrush](https://www.semrush.com/website/theskylive.com/overview/)，含月亮與彗星）。「night sky tonight」與台灣的搜尋量查不到公開數字。

## What Changes

- 新增 `/sky`：選城市、日期與時刻（1900 到 2100 年），看那一刻的星圖。第一句話寫出那時天色夠不夠暗、哪些行星在天上、有沒有月光
- 拖曳時間軸時，星圖在瀏覽器裡跟著轉動，也能播放整晚；沒有 JavaScript 時仍可用網址與表單選時刻
- 依方位列出那一刻找得到的東西：頭頂、東、南、西、北各有哪些行星、亮星與星座，寫出仰角，星座連到圖鑑
- 首頁的星圖下方連到 `/sky`；行星頁可以選日期，看那天晚上有哪些行星
- 常見問題：同一顆星為什麼每天早 4 分鐘升起、星圖的東西方向為什麼和地圖相反、實際看得到多少
- 公開 API 與 MCP 提供相同的資料

## Capabilities

### New Capabilities

- `sky-at-time`: 任選時刻的星空

### Modified Capabilities

- `planet-guide`: 可以選日期

## Impact

- 程式碼：新增 `($lang).sky`；把星圖的投影從 `sky-chart.server.ts` 抽成瀏覽器也能用的純函式；行星頁、首頁、選單、公開 API、語系檔、網站地圖與分享圖
- 相依套件：無
- 不包含：望遠鏡視野、深空天體、星圖的縮放，以及雲量（只有未來幾天有預報，看觀星天氣）
