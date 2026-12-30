## Why

「天上那顆很亮的星是什麼」是抬頭最常冒出來的疑問，`/sky` 現在卻沒有直接回答：「朝哪邊看」依方位列出名稱，訪客得先猜是哪一顆。南半球更看不到答案，因為第三亮的南門二沒有列出來。這一題的搜尋量查不到公開數字；[格林威治天文台](https://www.rmg.co.uk/stories/space-astronomy/what-was-bright-object-i-saw-sky-last-night)與 [Sky at Night](https://www.skyatnightmagazine.com/advice/brightest-star-in-night-sky) 都有專文回答，但沒有依城市與時刻計算。

## What Changes

- 星空頁的結論加一句：最亮的星是哪一顆、在哪個方向、多高，跟著日期、城市與滑桿改變。
- 新增「最亮的是哪幾顆？」，列出當時最亮的 5 顆行星與恆星。
- 「朝哪邊看」補上南方的四顆一等星（南門二、馬腹一、十字架二、十字架三）與北斗七星最亮的玉衡。
- 公開 API 與 MCP 的 `sky` 新增 `brightest`，`stars` 補上同樣五顆。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `sky-at-time`

## Impact

- `lib/astronomy/sky-view.ts`、`sky-frame.server.ts`、星空頁、兩個語系的 `sky.ts` 與 `sky-chart.ts`、API 的 `sky` 資源
