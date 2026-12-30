## Why

行星名稱是天文主題裡搜尋量最大的一群：[Keywords Everywhere](https://keywordseverywhere.com/ctl/top/space-keywords) 列出的全球每月搜尋量，jupiter 224 萬、saturn 183 萬、venus 150 萬、mercury 100 萬（含其他意思）、uranus 與 neptune 各 67 萬、saturns rings 6 萬。台灣的搜尋量查不到公開數字。

站上只有火星有專頁，其他六顆都擠在 `/planets`，沒有一頁直接回答「今晚看得到木星嗎」，也沒有人問得最多的「望遠鏡裡看起來是什麼樣子」：木星四顆衛星今晚的位置、土星環現在張開多少、金星是圓是彎、天王星和海王星要在哪幾顆星之間找。

## What Changes

- 新增 `/planets/<行星>`：水星、金星、木星、土星、天王星、海王星各一頁；`/planets/mars` 轉到既有的 `/mars`。
- 第一個畫面回答今晚（或選定的日期）在所選城市看不看得到，並畫出望遠鏡裡的樣子；看不到時畫下一次看得到的那一晚。
- 接下來幾次最好看的日期、不同器材看得到什麼、現在的距離與大小、常見問題與來源。
- `/planets` 的清單、火星頁與太陽系地圖連到各行星的頁面，sitemap 加入六頁。
- 天王星與海王星也預先算好看得到的期間，看不到時能說出下一次。

## Capabilities

### New Capabilities

- `planet-pages`

### Modified Capabilities

- `planet-guide`

## Impact

- 新的計算模組、頁面與兩個語系的文字；`planet-seasons.json` 多兩顆行星。
- 不移除任何頁面、欄位或 API。
