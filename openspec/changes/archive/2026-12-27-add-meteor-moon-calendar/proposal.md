# Proposal: add-meteor-moon-calendar

## Why

流星雨與滿月是每個月都有人搜尋的題目，但多數文章只寫「極大日與 ZHR」，讀者不知道自己的城市該幾點看、月光影不影響。本站可以把極大時刻、輻射點仰角與月光合併成「你今晚幾點看最好、大約看得到幾顆」。2027 年第一場象限儀座流星雨極大就在 1 月 4 日，適合作為首波內容。另外，可訂閱的天象行事曆能讓訪客持續回來。

## What Changes

- 新增流星雨列表頁 `/meteor-showers` 與每場流星雨的專頁 `/meteor-showers/<id>`，包含每小時預估流星數圖表與最佳觀賞時段
- 新增月相頁 `/moon`：今晚月相、可切換月份的月相月曆、接下來的朔弦望時刻
- 首頁新增「接下來的天象」，合併日月食、流星雨、滿月與火星衝
- 新增可訂閱的行事曆 `/calendar.ics`，依城市提供看得到的天象
- 主導覽新增「流星雨」「月相」，`sitemap.xml` 納入新頁面

## Capabilities

### New Capabilities

- `meteor-showers`: 主要流星雨的資料、觀賞條件計算、列表頁與專頁
- `moon-calendar`: 月相頁與月相月曆
- `event-calendar`: 合併各類天象的時間表，供首頁與行事曆訂閱使用

### Modified Capabilities

（無；導覽與 sitemap 依既有規格自動涵蓋新頁面）

## Impact

- 程式碼：`apps/web` 的路由、語系檔、`src/lib/astronomy`、`src/lib/site-pages.ts`、`src/lib/navigation.ts`
- 資料：13 場主要流星雨的活動參數（取自 IMO 2027 年流星雨年曆，衰減係數取自 Stellarium）
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
