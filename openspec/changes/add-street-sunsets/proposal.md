## Why

「懸日」是夕陽剛好落在街道盡頭的景象，每年都有新聞與人潮，屬於日出日落的主題，但站上完全沒有提到。中央氣象署每年 10 月公布次年的[懸日預報](https://www.cwa.gov.tw/Data/astronomy/2027_hanging_sun_forecast.pdf)，是 8 條街道的 PDF，只有當年，要自己找出「下一次是哪天、在哪裡」。這一題的搜尋量查不到公開數字。

用氣象署 2025 到 2027 年公布的 144 筆日期與時刻反推，每條街道的方位角三年都相同，因此可以自動算出任何年份，不需要每年人工更新。

## What Changes

- 日出日落底下新增子頁 `/sun/street-sunsets`：第一個畫面寫出下一次懸日是哪幾天、哪條街、幾點；下方列出一整年 8 條街道的日期與時刻，可以切換年份。
- 說明懸日是什麼、為什麼一年兩次、站在哪裡看、護眼與交通安全、和曼哈頓懸日的關係。
- 日出日落頁與看日出日落的地點互相連結，選單、sitemap 與 llms.txt 加入這一頁。
- 公開 API 與 MCP 新增 `street-sunsets`。

## Capabilities

### New Capabilities

- `street-sunsets`

### Modified Capabilities

- `sun-times`

## Impact

- 新的 `lib/astronomy/street-sunsets.ts`、頁面、兩個語系的文字與 API 資源；導覽與網站頁面清單。
- 不移除任何既有欄位或頁面。
