# Proposal: add-embed-widgets

## Why

天文社團、學校與部落格常想在自己的網站放「今天的月相」或「下一次流星雨」。提供貼上就能用的小工具，對方不必自己維護資料，每個小工具也會帶人回到本站，是長期累積訪客最穩定的方式。

## What Changes

- 新增可嵌入的小工具：今天的月相、接下來的天象，可選城市、語言與亮暗
- 新增 `/widgets` 說明頁：選好設定、預覽、複製程式碼
- 開發者頁與頁尾加上連結

## Capabilities

### New Capabilities

- `embed-widgets`: 可嵌入的小工具

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).embed.$widget`、`routes/($lang).widgets`、`lib/embed/**`、開發者頁與頁尾連結、語系檔、分享圖
- 相依套件：無新增
- 隱私：小工具不執行 JavaScript、不設 cookie、不追蹤
