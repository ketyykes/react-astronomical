## Why

日出日落頁只在路徑圖的圖說寫正午的仰角，沒有回答「太陽什麼時候在頭頂」「影子什麼時候最短」。每年夏至前後，北回歸線的「立竿無影」都有[新聞](https://www.cna.com.tw/news/ahel/201906180176.aspx)，但報導多半只寫夏至與北回歸線；高雄、台南與香港其實各有兩天，日期也不是夏至。[香港天文台](https://www.hko.gov.hk/en/gts/astron2028/files/2028simp-paths-sun.pdf)每年公布香港的兩個日期，台灣各城市則沒有找到公布的日期。這一題的搜尋量查不到公開數字。

## What Changes

- 日出日落頁新增「正午的太陽有多高？」：當天正午的時刻與仰角、1 公尺高的竿子影子多長、指向哪邊，以及這一年影子最短與最長的日子。
- 說明正午為什麼很少剛好是 12:00，以及「立竿無影」。
- 公開 API 與 MCP 的 `sun` 加上 `solarNoonShadowRatio` 與 `shortestNoonShadowDates`。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `sun-times`

## Impact

- `lib/astronomy/sun-times.ts`、日出日落頁、兩個語系的 `sun.ts`、API 的 `sun` 資源
