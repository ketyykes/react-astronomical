## ADDED Requirements

### Requirement: 距離與視差不符

資料庫的距離和視差換算的結果相差超過一成時，很近的行星 SHALL 改用視差換算，並在來源說明；資料庫沒有距離但已知很近的，SHALL 以有來源的視差補上。

#### Scenario: GJ 411 b

- **WHEN** 使用者看離地球最近的系外行星
- **THEN** 看得到 GJ 411 b，距離 8.31 光年，排在巴納德星與 Luhman 16 b 之後
