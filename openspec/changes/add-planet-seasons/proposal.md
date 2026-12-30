## Why

「土星什麼時候看得到」「金星幾月會出現在傍晚」是找行星時的基本問題，同類網站有逐月的整理（[Sky at Night Magazine](https://skyatnightmagazine.com/advice/skills/astronomy-guide-viewing-planets-night-sky)、[劍橋大學出版社的木星與土星](https://www.cambridge.org/turnleft/pages/the_planets/jupiter_and_saturn_2027)），但都是寫給一個地區看的。行星頁只能一晚一晚查，看不到的行星也只說原因，沒說什麼時候會再出現。這一題的搜尋量查不到公開數字；相關的 saturn、venus 是單字，混有其他意思，不列。

## What Changes

- 行星頁新增「接下來一年，哪顆行星什麼時候看得到？」：依所選城市，把五顆肉眼行星分成午夜前與午夜後，畫出並列出看得到的期間。
- 「七顆行星怎麼找」裡看不到的肉眼行星，補上下一次看得到的日期。
- 公開 API 與 MCP 的 `planets` 加上 `visibleSeasons`。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `planet-guide`

## Impact

- `apps/web/scripts`、`lib/astronomy/planet-seasons.*`、行星頁與兩個語系的文字、API 的 `planets` 資源、`DESIGN.md`
