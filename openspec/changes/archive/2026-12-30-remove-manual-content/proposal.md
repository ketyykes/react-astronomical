## Why

網站上有些內容要靠人工更新，而且變動頻率中或高：封路與開放時間、太空站組員、探測器的儀器、未來任務的時間。沒有人更新時，過期的內容會被當成現況，比沒有寫更糟。

## What Changes

- 看日出與觀星地點：拿掉封路、管制與開放時間的公告，每個地點改成一句「出發前請先看官方公告」與管理單位的連結。不再推薦去哪裡，只比較雲量與時刻。
- 太空站：組員名單與除役時程改成 NASA 的連結。
- 探測器：拿掉任務現況與儀器，保留自動計算的距離、速度與方向；已經失聯的仍寫最後一次聯絡的日期。
- 未來任務：從月球、火星、探測器、發射與小行星頁拿掉，包含福衛八號第二顆、阿提米絲三號與 MMX 的目標時間；自動取得的發射清單保留。
- 火星：拿掉「現在誰在火星」。
- 小行星：阿波菲斯的說明改成不分時態，掠過之後也不會說成未來。
- 登陸地點與 2036 年以前的大型小行星保留，畫面上寫清楚截至或查詢的日期。
- **BREAKING** 公開 API 與 MCP：`stargazing-spots` 拿掉 `accessCheckedOn`、`access`、`notice`，`bestSpot` 改名為 `clearestSpot`；`sun-spots` 拿掉 `notices`，新增 `officialUrl`。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `taiwan-stargazing-spots`、`sun-spots`、`iss-passes`、`deep-space-tracker`、`future-missions`、`launch-schedule`、`mars-guide`、`landing-sites`、`public-api`

## Impact

- `apps/web` 的地點、太空站、探測器、火星、月球、發射與小行星頁，公開 API、MCP、純文字版與兩個語系的文字
