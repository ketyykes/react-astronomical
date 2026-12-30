## Why

盤點清單第 18 項，三個小缺口：太空史上的今天有三分之二的日子沒有大事，只看得到下一則；很多人問航海家號還開著哪些儀器；系外行星的總數在各網站差很多，因為有的把候選行星也算進去，頁面沒有說明差別。

## What Changes

- 今天沒有大事時，除了下一則，也列出上一則
- 深空探測器頁加上「航海家號還開著哪些儀器？」
- 系外行星頁加上「『候選』和『已確認』差在哪裡？」

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `space-history`：沒有大事的日子
- `deep-space-tracker`：儀器狀態的問答
- `exoplanet-explorer`：候選與已確認的問答

## Impact

- `lib/history/history.server.ts`、三頁的元件與語系檔
