## Why

「月亮上的黑影是什麼」「玉兔在哪裡」是看月亮時常問的問題，尤其在中秋。月相頁說得出月亮幾點升起、亮多少，卻沒有說明月面上看到的是什麼。同類網站都有月面圖，例如 [NASA 的觀月指南](https://science.nasa.gov/moon/viewing-guide/)、[Sky at Night 的月海介紹](https://www.skyatnightmagazine.com/space-science/lunar-maria-guide-list-seas-moon)與 [Sky & Telescope](https://skyandtelescope.org/observing/take-a-moon-walk-tonight/)。這一題的搜尋量查不到公開數字。

## What Changes

- 月相頁新增「月亮上的黑影是什麼？」：NASA 影像做成的月球正面圖，標出十片月海與四個肉眼有機會看到的隕石坑。
- 沒被太陽照到的部分在圖上變暗，並寫出所選的那一晚照得到哪些月海、哪個隕石坑剛好在明暗交界線旁。
- 說明黑影是凝固的熔岩，以及怎麼把它看成兔子。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `moon-calendar`

## Impact

- `routes/($lang).moon`、兩個語系的 `moon.ts`、`public/moon-near-side.webp`（約 25 KB，延遲載入）與產生它的指令、`DESIGN.md`
