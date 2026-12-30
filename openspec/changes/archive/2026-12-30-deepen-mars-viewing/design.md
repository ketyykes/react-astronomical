# Design: deepen-mars-viewing

## Context

- 行星頁已有任何一天的觀看時段，計算共用同一套函式。

## Goals

- 第一次想看火星的人知道幾點、往哪看

## Non-Goals

- 逐日的時刻表：行星頁可以選任何一天

## Decisions

### Decision: 只算今晚與火星衝那晚

**Choice**: 今晚與衝那晚各算一次；衝離現在超過 300 天時不寫那一晚。

**Rationale**: 每多算一晚約 1 毫秒，其他日期可以到行星頁查。

### Decision: 火星車的照片用連結

**Choice**: 連到 NASA 的原始影像頁，不在頁面上直接顯示最新一張。

**Rationale**: 影像端點沒有官方文件，隨時可能改；最新一張常常是檢查儀器用的局部畫面，放在頁面上看不懂。

### Decision: 任務現況寫明查證日期

**Choice**: 內容寫在語系檔，頁面標出查證日期；查不到官方狀態的直接說查不到。

**Rationale**: 沒有可以自動取得的狀態資料。

## Risks / Trade-offs

- [Trade-off] 任務現況要定期人工更新

## Open Questions

（無）

## Deferred Findings

（無）
