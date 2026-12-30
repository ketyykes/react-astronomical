## Why

第三輪盤點以 2027 年 1 到 3 月大家會查的問題，逐頁檢查答案在不在、說得清不清楚。

## What Changes

- 月相：滿月那天寫出是不是超級月亮、是不是全年最大；標出除夕
- 首頁：超級月亮標在名稱上；行星天象連到那一晚的行星頁
- 行星：半夜前就升起的寫成「半夜前到清晨」，不再歸在清晨
- 極光：27 天展望從三天預報之後開始；回答太陽活動高峰過後還看不看得到
- 流星雨專頁：附上國際流星組織的來源、天氣與觀星地點的連結，說明新聞的顆數為什麼比較多
- 日月食專頁：全部城市都看不到時不列整張表；看不到時附直播頁
- 船底座：老人星（壽星）在台灣什麼時候看得到
- 阿提米絲三號：寫出最快 2027 年 6 月

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `moon-calendar`、`tonight-sky`、`event-calendar`、`planet-guide`、`aurora-forecast`、`meteor-showers`、`eclipse-detail`、`constellation-guide`

## Impact

- 各頁的元件與語系檔、`lunar-calendar.ts`、`upcoming-events.server.ts`、`aurora-forecast.server.ts`；公開 API 的節日多一個 `newYearEve`
