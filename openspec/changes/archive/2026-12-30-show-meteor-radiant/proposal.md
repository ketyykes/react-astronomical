## Why

「流星雨要朝哪邊看」是每一場都會被問的問題。專頁只寫了輻射點的方位與仰角，沒有圖，也沒解釋輻射點是什麼；同類網站（[EarthSky](https://earthsky.org/astronomy-essentials/everything-you-need-to-know-quadrantid-meteor-shower/)、[Orbital Radar](https://orbitalradar.com/meteor-showers/quadrantids)、[Farmers' Almanac](https://www.farmersalmanac.com/quadrantid-meteor-shower)）都會用北斗七星這類好認的星當路標。這一題單獨的搜尋量查不到公開數字；meteor shower 全球每月約 45 萬次（[Keywords Everywhere](https://keywordseverywhere.com/ctl/top/space-keywords)，第三方估計）。下一場象限儀座流星雨在 2027 年 1 月 4 日極大，馬上用得到。

## What Changes

- 流星雨專頁新增「流星從哪裡飛出來？」：顆數最多那一刻、所選城市的全天星圖，標出輻射點，並說明輻射點是什麼。
- 寫出輻射點離哪顆好認的亮星幾度，並說明怎麼把圖轉成眼前的天空。
- 連到星空頁的同一個時刻，可以拖曳時間看天空怎麼轉。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `meteor-showers`

## Impact

- `routes/($lang).meteor-showers.$id`、共用的 `SkyChartFigure`、兩個語系的 `meteors.ts`、`DESIGN.md`
