# Test Plan: add-meteor-moon-calendar

## meteor-showers

### Requirement: 流星雨極大時刻

| Test name                              | Scenario           | Assertion                                 | Why first          | Tier |
| -------------------------------------- | ------------------ | ----------------------------------------- | ------------------ | ---- |
| `peak_time_matches_published_forecast` | 與已發布的預報相符 | 2025 象限儀座 → 01-03 14:30–17:30Z        | 歲差換算最容易漏掉 | unit |
| `next_peak_crosses_year_boundary`      | 跨年的下一次極大   | 自 2026-12-28 → 2027-01-04 03:30Z ±1 小時 | 跨年邊界           | unit |

### Requirement: 城市觀賞條件

| Test name                           | Scenario               | Assertion                                                            | Why first        | Tier |
| ----------------------------------- | ---------------------- | -------------------------------------------------------------------- | ---------------- | ---- |
| `rate_is_zero_when_radiant_is_down` | 輻射點未升起時沒有流星 | 仰角 ≤ 0 的小時 → 0                                                  | 公式邊界         | unit |
| `moonlight_lowers_expected_rate`    | 月光降低預估值         | 英仙座新月年（2026）最高值 > 滿月年（2025）；後者月光影響為 `severe` | 月光模型方向正確 | unit |
| `taipei_geminids_best_window`       | 台北的雙子座流星雨     | 2027 → 最佳時段在 12/14 夜、仰角 > 60                                | 端到端計算       | unit |

### Requirement: 流星雨列表頁

| Test name                         | Scenario     | Assertion                                           | Why first | Tier |
| --------------------------------- | ------------ | --------------------------------------------------- | --------- | ---- |
| `meteor_list_answers_next_shower` | 下一場流星雨 | `/meteor-showers` HTML 開頭句含流星雨名稱與極大時刻 | AEO 承諾  | e2e  |
| `meteor_list_rows_are_complete`   | 列表內容     | 13 列，各有名稱、日期、ZHR、月光影響與連結          | 主要路徑  | e2e  |

### Requirement: 流星雨專頁

| Test name                           | Scenario             | Assertion                                | Why first    | Tier |
| ----------------------------------- | -------------------- | ---------------------------------------- | ------------ | ---- |
| `shower_page_answers_when_to_watch` | 專頁直接回答何時看   | 直接請求 HTML 含最佳時段、預估數、母天體 | 主要答案     | e2e  |
| `rate_chart_has_table_equivalent`   | 圖表有等價的文字資料 | 圖有名稱；表格列數等於長條數             | 無障礙       | e2e  |
| `unknown_shower_returns_404`        | 不存在的流星雨       | 404                                      | 防止軟性 404 | e2e  |

## moon-calendar

### Requirement: 目前月相

| Test name                                | Scenario         | Assertion                                    | Why first      | Tier |
| ---------------------------------------- | ---------------- | -------------------------------------------- | -------------- | ---- |
| `next_full_moon_matches_reference`       | 下一次滿月       | 自 2026-12-28 → 2027-01-22 12:17Z ±2 分      | 正確性         | unit |
| `moon_disc_flips_in_southern_hemisphere` | 南半球的月面方向 | `/moon?city=sydney` 的月面圖形與台北方向相反 | 常被忽略的細節 | e2e  |

### Requirement: 月相月曆

| Test name                             | Scenario         | Assertion                                   | Why first | Tier |
| ------------------------------------- | ---------------- | ------------------------------------------- | --------- | ---- |
| `month_calendar_has_every_day`        | 指定月份         | 2027-01 → 31 天，22 日為 full               | 主要路徑  | unit |
| `invalid_month_falls_back_to_current` | 無效月份         | `2027-13`、`1899-12`、`abc` → 目前月份      | 輸入驗證  | unit |
| `month_navigation_keeps_city`         | 切換月份保留城市 | 點下個月 → `/moon?month=2027-02&city=tokyo` | 狀態保存  | e2e  |

## event-calendar

### Requirement: 合併天象時間表

| Test name                             | Scenario         | Assertion                                                | Why first      | Tier |
| ------------------------------------- | ---------------- | -------------------------------------------------------- | -------------- | ---- |
| `events_are_sorted_by_time`           | 依時間排序       | 自 2026-12-28 台北 → 首項象限儀座，其後 1/22 滿月        | 主要路徑       | unit |
| `events_exclude_eclipses_not_visible` | 排除看不到的食   | 台北 2027 不含 8/2 日食，倫敦包含                        | 防止誤導       | unit |
| `events_include_mars_opposition`      | 納入火星衝       | 台北自 2026-12-28 → 含 2027-02-19 火星衝，路徑 `/mars`   | 首頁內容多樣性 | unit |
| `full_moon_links_to_its_month`        | 滿月連到當月月曆 | 2027 年 2 月滿月 → `/moon?month=2027-02`（城市當地月份） | 連結正確性     | unit |

### Requirement: 首頁預告

| Test name                         | Scenario     | Assertion                | Why first  | Tier |
| --------------------------------- | ------------ | ------------------------ | ---------- | ---- |
| `home_lists_five_upcoming_events` | 首頁顯示預告 | 5 項且都有連結與距今天數 | 導流到內頁 | e2e  |

### Requirement: 可訂閱的行事曆

| Test name                             | Scenario             | Assertion                                           | Why first              | Tier |
| ------------------------------------- | -------------------- | --------------------------------------------------- | ---------------------- | ---- |
| `calendar_feed_is_valid_ics`          | 行事曆格式           | `text/calendar`、CRLF、每行 ≤ 75 位元組、含象限儀座 | 格式錯誤會整份無法匯入 | unit |
| `calendar_uids_are_stable`            | 更新時不重複建立事件 | 兩個日期產生的共同事件 UID 相同                     | 防止重複事件           | unit |
| `home_links_to_calendar_subscription` | 從網頁訂閱           | 首頁有 `webcal://` 與下載連結，含城市參數           | 主要入口               | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
