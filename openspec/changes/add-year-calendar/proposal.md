# Proposal: add-year-calendar

## Why

每到年底年初，很多人會查「2027 天象」「2027 流星雨日期」。站上有完整的資料，卻只有接下來幾筆與可訂閱的行事曆，沒有一頁能看整年、收藏或列印。

## What Changes

- 新增 `/calendar/<年>`（2026 到 2035 年），依月份列出整年的日食、月食、流星雨、滿月、行星衝、相合、大距與四季的開始
- 開頭列出這一年最值得看的幾件事
- 首頁「接下來的天象」加上整年天象的連結

## Capabilities

### New Capabilities

- `year-calendar`: 整年天象

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).calendar.$year`、`lib/astronomy/year-events.server.ts`、首頁連結、網站地圖、語系檔、分享圖
- 相依套件：無新增
- 不影響：`/calendar.ics` 與 `get_sky_events`
