# Proposal: add-milky-way-guide

## Why

「什麼時候看得到銀河」是觀星與攝影的人每年都會搜尋的問題。答案取決於日期、緯度與月光，站上有這些計算，卻沒有直接回答。

## What Changes

- 新增 `/milky-way`：今晚看不看得到銀河最亮的部分、什麼時段、朝哪個方向
- 接下來 12 個月每一晚可以看多久的圖，並列出每個月最好的幾晚
- 說明需要多暗的天空，以及怎麼找
- API 與 MCP 提供同樣的資料

## Capabilities

### New Capabilities

- `milky-way-guide`: 銀河觀賞時間

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).milky-way`、`lib/astronomy/milky-way*`、代理資源、語系檔、分享圖，首頁或星座頁加一個連結
- 相依套件：無新增；不需要外部資料
