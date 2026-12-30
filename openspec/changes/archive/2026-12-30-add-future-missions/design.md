# Design: add-future-missions

## Context

- 發射頁的清單來自外部來源，只有近期幾十筆，沒有說明也沒有中文。

## Goals

- 一份資料，四頁共用，不重複

## Non-Goals

- 完整的發射清單
- 技術驗證與小型衛星

## Decisions

### Decision: 照官方的說法寫時間

**Choice**: 時間是文字，照各單位公布的精度寫，例如「2028年底前」；另外記下最晚的日期，過了就不再列出。

**Rationale**: 換算成日期會比官方說得更準。過期不列，才不會說已經發生的事還沒發生。

### Decision: 發射頁只列重點

**Choice**: 發射頁列八項左右，並連到月球、火星與深空探測器頁的完整清單。

**Rationale**: 四頁重複同一份長清單沒有幫助。

### Decision: 沒有列出的也說明

**Choice**: 火星樣本返回已取消，DAVINCI 與 VERITAS 的預算未定，在清單後面用一句話說明。

**Rationale**: 讀者可能就是為了查這幾項而來。

## Risks / Trade-offs

- [Risk] 時程常改 → Mitigation: 寫明查證日期與來源，過了最晚日期自動不列

## Open Questions

（無）

## Deferred Findings

- 國際太空站除役的時間放在太空站頁處理。
- 2027 年 8 月 MMX 抵達後，火星頁的「正在飛去的」要更新。
