## Why

「今天是什麼節氣」「下一個節氣是哪一天」是台灣很常問的問題，整年天象頁有 24 個節氣的時刻，卻要讀者自己對照今天的日期。這一題的搜尋量查不到公開數字；每年由中央氣象署的日曆資料表與[臺北天文館年鑑](https://www-ws.gov.taipei/001/Upload/439/relfile/21703/3425086/26a88cec-7828-4623-995c-ea7b402723cc.pdf)公布。

## What Changes

- 整年天象頁的節氣區塊先寫今天是什麼節氣、下一個是哪一天、還有幾天，清單標出現在的那一個。
- 日出日落頁談冬至的常見問題連到節氣清單。
- 公開 API 與 MCP 的 `sun` 加上 `solarTerm`。
- 站內連結可以同時帶城市與錨點。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `year-calendar`
- `sun-times`
- `observing-city`

## Impact

- `lib/astronomy/solar-terms.server.ts`、整年天象頁、日出日落頁的常見問題、`useCityPath`、API 的 `sun` 資源
