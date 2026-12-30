## ADDED Requirements

### Requirement: 系外行星資料

公開 API 與 MCP SHALL 提供已確認的系外行星總數、離地球最近的，以及大小與星光最接近地球的行星，並附取得日期。說明 MUST 提醒不知道有沒有大氣、水或生命。

#### Scenario: 問最近的系外行星

- **WHEN** 代理查詢系外行星
- **THEN** 第一顆是比鄰星 b，距離 4.24 光年

### Requirement: 登陸地點資料

公開 API 與 MCP SHALL 提供月球與火星每一次軟著陸的日期、單位、座標、結果與現況，並附查證日期。只有大略位置的 MUST 標示。引用的網頁 MUST 是該天體的登陸頁。

#### Scenario: 問火星上有哪些登陸器

- **WHEN** 代理以 `body=mars` 查詢
- **THEN** 得到火星的任務，引用網址是火星登陸地點頁
