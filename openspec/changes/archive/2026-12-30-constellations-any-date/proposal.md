## Why

星座頁只答今晚。「8 月看得到什麼星座」是常見的問法：Star Walk、Constellation Guide 與 Go Astronomy 都有依月份整理的頁面。公開的搜尋量查不到。行星、月相、日出與星空頁都已經可以選日期，只剩星座頁不行。

## What Changes

- 星座頁加上日期選擇，1900 到 2100 年任何一晚。
- 連到同一晚的星圖。
- 公開 API 與 MCP 的 `constellations` 加上 `date`，不影響原本的用法。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `constellation-guide`

## Impact

- `apps/web/src/routes/($lang).constellations._index`、兩個語系的 `constellations`、`star-guide`、`developers`，以及 API 的 `constellations` 資源
