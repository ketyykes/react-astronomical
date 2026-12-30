# Design: deepen-iss-questions

## Context

- 太空站頁已有過境預報、即時位置與五題常見問題。

## Goals

- 分得出太空站和一排光點

## Non-Goals

- 星鏈衛星的過境預報：軌道變動快，需要另外的資料來源

## Decisions

### Decision: 組員寫明查證日期

**Choice**: 答案寫出查證日期、遠征隊編號與預定結束的時間，並連到 NASA 的組員頁。

**Rationale**: 組員大約半年換一次，沒有可靠又免費的資料來源可以自動取得；寫明日期，讀者才知道是不是舊的。

## Risks / Trade-offs

- [Trade-off] 換班後要人工更新：預定是 2027 年春天

## Open Questions

（無）

## Deferred Findings

- 每次過境的亮度估計：公式的誤差約 1 等，先不加。
- 2027 年春天換班後更新組員；美國延長太空站的法案簽署後更新年份。
