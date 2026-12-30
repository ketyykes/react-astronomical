## 測試

| 測試                                        | 層級   | 確認的事                               |
| ------------------------------------------- | ------ | -------------------------------------- |
| `solar_terms_match_official_almanac`        | 單元   | 2027 年 24 個節氣和氣象署差不到 1 分鐘 |
| `every_calendar_year_has_solar_terms`       | 單元   | 每一年都有 24 個                       |
| `phases_show_global_times_when_not_visible` | 單元   | 2027 年 8 月 2 日全球的起訖            |
| `prediction_shows_only_for_its_year`        | 瀏覽器 | 2027 年的象限儀座有預測，雙子座沒有    |
| `history_events_are_complete`               | 單元   | 新增的大事依序、有來源                 |
