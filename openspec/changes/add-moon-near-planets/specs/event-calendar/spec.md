# Specification: event-calendar

## ADDED Requirements

### Requirement: 月亮靠近行星

系統 SHALL 在合併的天象時間表、首頁預告與可訂閱的行事曆，列入所選城市看得到、相距 3 度以內的月亮靠近金星、火星、木星或土星，連到那一晚的月相頁。

#### Scenario: 很近才列入

- **WHEN** 以台北查詢 2027 年 3 月的天象
- **THEN** 包含 3 月 19 日月亮靠近木星，不包含 3 月 10 日相距超過 6 度的土星
