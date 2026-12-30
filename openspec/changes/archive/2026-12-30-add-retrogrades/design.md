# Design: add-retrogrades

## Context

- 行星大事的時刻已用 Astronomy Engine 事先算好，存成資料檔。

## Goals

- 查得到當地日期，也知道那不是真的倒退

## Non-Goals

- 占星的說法

## Decisions

### Decision: 事先算好 2026 到 2035 年

**Choice**: 以地心視黃經每天的變化由正轉負、由負轉正的時刻作為起訖，二分到 1 分鐘；共 83 筆。

**Rationale**: 即時搜尋要算幾百次行星位置，會用掉大部分的伺服器時間。和 JPL Horizons 逐筆比對，83 筆都沒有缺漏；水星、金星、火星、木星最多差約 8 分鐘，土星、天王星、海王星最多差約 36 分鐘。

### Decision: 放在行星頁，不另開頁面

**Choice**: 標題直接用「水星逆行是什麼時候？」，其他行星放在同一張表。

**Rationale**: 內容只有日期與一段說明，不足以成為一頁。

## Risks / Trade-offs

- [Trade-off] 日期依所選城市換算，會和用美國時間的網站差一天，頁面註明是當地日期

## Open Questions

（無）

## Deferred Findings

- 166 個起訖時刻裡，有 4 個因為上述誤差在某些時區會差一天，例如 2033 年 10 月 11 日天王星在台灣的日期。接近那時再以 Horizons 校正。
- 資料到 2035 年，2034 年底以前要重新產生。
