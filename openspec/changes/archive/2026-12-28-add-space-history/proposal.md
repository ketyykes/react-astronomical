# Proposal: add-space-history

## Why

「歷史上的今天」每天都有新內容，會讓人回來看，也容易分享。站上有現在與未來的天象，卻沒有人類探索太空的故事。

## What Changes

- 新增 `/history`：太空史上的今天，以及整年依日期排列的大事
- 每則說明發生什麼事、距今幾年，並連到站內相關頁面與來源
- 首頁加上今天（或最近的下一則）的大事
- API 與 MCP 提供同樣的資料

## Capabilities

### New Capabilities

- `space-history`: 太空史上的今天

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).history`、`lib/history/**`、首頁一行、代理資源、語系檔、分享圖
- 相依套件：無新增
