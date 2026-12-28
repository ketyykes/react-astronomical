# Proposal: add-solar-system-map

## Why

「太陽系現在長什麼樣子」「木星離地球多遠」是天文網站最常被查的題目，也最適合用畫面回答。本站有今晚看得到的行星，但沒有從太陽系上方看全貌的頁面，訪客不容易理解為什麼有些行星這陣子看不到。

## What Changes

- 新增 `/solar-system`：從北方俯瞰太陽系，標出八大行星此刻的位置
- 可拖動日期或播放，看行星如何運行；可切換「看得清楚」與「真實距離」兩種比例
- 列出每顆行星此刻與地球、太陽的距離，以及光要走多久
- 公開 API 與 MCP 提供相同的資料

## Capabilities

### New Capabilities

- `solar-system-map`: 八大行星在任一日期的位置、距離與俯瞰圖

### Modified Capabilities

（無）

## Impact

- 程式碼：`apps/web/src/routes/($lang).solar-system/`、`apps/web/src/lib/astronomy/solar-system*`、資源登錄表、行星頁的入口、頁面清單、分享圖
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
