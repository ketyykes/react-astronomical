## Why

「行星連珠」（planetary alignment）全球每月約 6.1 萬次搜尋（[Keywords Everywhere](https://keywordseverywhere.com/ctl/top/space-keywords) 的估計）。行星頁只在常見問題寫了一次寫死的日期，而且只有台北；新聞列的次數很多，但常把看不到的也算進去。

## What Changes

- 行星頁新增「接下來什麼時候有行星連珠？」，依所選城市預先計算到 2035 年。
- 取代常見問題裡寫死日期的那一題。
- 公開 API 與 MCP 的 `planets` 加上 `alignments`。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `planet-guide`

## Impact

- `apps/web/scripts`、`lib/astronomy/planet-parades.*`、行星頁與兩個語系的文字、API 的 `planets` 資源
