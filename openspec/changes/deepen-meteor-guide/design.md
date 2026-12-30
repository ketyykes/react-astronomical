# Design: deepen-meteor-guide

## Context

- 顆數依 ZHR、輻射點仰角、活動曲線與天色計算，天色以極限星等的損失表示，暮光與月光只計較亮的一方。
- 觀測夜取離極大最近的一夜，每 30 分鐘一筆。

## Goals

- 第一句話就知道今晚值不值得看
- 住在市區的人知道自己看得到幾顆
- 極大那晚沒空時，知道哪一晚可以代替

## Non-Goals

- 依實際地點查光害
- 偶發流星與爆發的預報

## Decisions

### Decision: 用三種天空表示光害

**Choice**: 市中心的極限星等取 4 等、郊外 5.5 等、高山暗空 6.5 等，月光或暮光再加上光害：先換算成天空的亮度相加，再換算回極限星等。

**Rationale**: 顆數公式本來就用極限星等，換算方式和 IMO 相同（每差 1 等，顆數差 r 倍）。讀者知道自己在市區還是郊外，不知道自己的極限星等。數值依[波特爾光害分級](https://skyandtelescope.org/astronomy-resources/light-pollution-and-astronomy-the-bortle-dark-sky-scale)：市中心 4 等以下，郊區約 5.5 到 6 等。

### Decision: 前後各三晚

**Choice**: 專頁列出極大那一夜與前後各三夜，用同一套計算，標出顆數最多的一夜。

**Rationale**: 象限儀座的高峰只有幾小時，差一晚就剩幾顆；英仙座前後兩三晚都還不錯。這正是讀者要比較的。

### Decision: 今晚的顆數把活動中的流星雨加總

**Choice**: 今晚在活動期間內的每一場各自計算，寫出最多的那一場與每小時約幾顆；都不到 1 顆時，直接說今晚沒有值得等的流星雨，並寫出下一場。

**Rationale**: 活動期間很長，「活動中」不等於看得到。只說活動中會讓人白等。

## Risks / Trade-offs

- [Trade-off] 活動曲線在離極大三天以上時不準，只寫整數，並註明是估計
- [Risk] 同一頁多算幾晚 → Mitigation: 每晚約 1 毫秒，只在專頁計算

## Open Questions

（無）

## Deferred Findings

（無）
