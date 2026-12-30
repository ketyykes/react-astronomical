# Test Plan: deepen-moon-guide

## moon-calendar

### Requirement: 查某一天的月亮

| Test name                        | Scenario               | Assertion                                                                 | Why first      | Tier |
| -------------------------------- | ---------------------- | ------------------------------------------------------------------------- | -------------- | ---- |
| `moon_times_match_almanac`       | 中秋、當天沒有月出     | 台北 2027 年 24 天的月出、中天、月落與天文館相差 1 分鐘內，沒有的日子相同 | 內容的可信度   | unit |
| `moon_phase_matches_engine`      | 查某一天的月亮         | 1900 到 2100 年的月相、照亮比例與距離和 Astronomy Engine 相差在誤差內     | 換掉計算方式   | unit |
| `night_visibility_answers_first` | 中秋、半夜才升起、新月 | 整晚、升起之後、落下之前、看不到四種句型，中英文                          | 第一句話       | unit |
| `night_events_are_in_order`      | 查某一天的月亮         | 14 個城市、1900 到 2100 年抽查：月出、最高、月落依序，和結論的時刻一致    | 倫敦的極端情形 | unit |
| `selected_date_is_shareable`     | 中秋、日期無效         | 選日期後網址與內容改變，無效日期等於沒有指定；沒有 JavaScript 也能用      | 主要操作       | e2e  |

### Requirement: 每天的月出與月落

| Test name                          | Scenario     | Assertion                            | Why first  | Tier |
| ---------------------------------- | ------------ | ------------------------------------ | ---------- | ---- |
| `month_lists_rise_and_set_by_date` | 和天文館相符 | 每一天的時刻依當地日期，沒有時寫出來 | 容易差一天 | unit |

### Requirement: 農曆

| Test name                       | Scenario       | Assertion                                                                 | Why first    | Tier |
| ------------------------------- | -------------- | ------------------------------------------------------------------------- | ------------ | ---- |
| `lunar_dates_match_observatory` | 閏月、農曆新年 | 香港天文台的 40 個日期，含每個閏月類型與 4 個修正；每月 29 或 30 天且連續 | 差一天就全錯 | unit |

### Requirement: 目前月相

| Test name                                | Scenario         | Assertion                  | Why first | Tier |
| ---------------------------------------- | ---------------- | -------------------------- | --------- | ---- |
| `moon_page_answers_next_quarters`        | 下一次滿月       | 既有的測試，加上開頭的結論 | 不能壞掉  | e2e  |
| `moon_disc_flips_in_southern_hemisphere` | 南半球的月面方向 | 既有的測試                 | 不能壞掉  | e2e  |

### Requirement: 月相月曆

| Test name                        | Scenario                   | Assertion                                                        | Why first | Tier |
| -------------------------------- | -------------------------- | ---------------------------------------------------------------- | --------- | ---- |
| `moon_page_fits_small_screens`   | 指定月份                   | 320px，以及預設字級 1.5 倍時沒有水平捲動，月相頁與年份頁、中英文 | 欄位很多  | e2e  |
| `month_calendar_shows_every_day` | 指定月份、無效月份         | 既有的測試，加上農曆；320px 不捲動                               | 格子變擠  | e2e  |
| `calendar_day_opens_that_date`   | 點選日期、切換月份保留城市 | 點 15 日後網址與開頭改變                                         | 新的操作  | e2e  |

## full-moon-years

### Requirement: 一整年的滿月

| Test name                            | Scenario              | Assertion                                                          | Why first    | Tier |
| ------------------------------------ | --------------------- | ------------------------------------------------------------------ | ------------ | ---- |
| `moon_quarters_match_almanac`        | 和天文館相符          | 2027 年 50 個朔弦望相差 1 分鐘內；資料連續、沒有遺漏               | 所有頁面共用 | unit |
| `full_moons_are_marked`              | 2027 年               | 每一列的日期、農曆、標示、時刻與距離；日月食寫出所選城市看不看得到 | 一眼看完     | unit |
| `blue_moon_is_the_second_in_a_month` | 一個月有兩次滿月      | 2026、2027、2037 年                                                | 容易標錯     | unit |
| `year_lists_every_full_moon`         | 2027 年、年份超出範圍 | 12 次、最大與最小、中秋、月食的標示；跨年的滿月依城市當地日期      | 新頁面的核心 | unit |

### Requirement: 超級月亮與中秋的說明

| Test name                           | Scenario       | Assertion                            | Why first    | Tier |
| ----------------------------------- | -------------- | ------------------------------------ | ------------ | ---- |
| `supermoons_match_published_list`   | 超級月亮的標準 | 2026 到 2050 年和 Espenak 的清單相同 | 標準不只一種 | unit |
| `mid_autumn_statistics_are_current` | 中秋的月亮     | 文字裡的 76、97、28 年和資料一致     | 寫死的數字   | unit |

### Requirement: 可被找到與引用

| Test name                              | Scenario     | Assertion                                         | Why first  | Tier |
| -------------------------------------- | ------------ | ------------------------------------------------- | ---------- | ---- |
| `moon_api_matches_the_page`            | 由月相頁過來 | 公開 API 的日期、月出月落、農曆與滿月表和頁面相同 | 對外的契約 | unit |
| `full_moons_api_lists_a_year`          | 由月相頁過來 | 每一次滿月與新月、日月食與中秋；沒有指定時是今年  | 對外的契約 | unit |
| `full_moon_year_is_linked_and_indexed` | 由月相頁過來 | 連結、前後年份、網站地圖、分享圖                  | 要能被找到 | e2e  |

## event-calendar

### Requirement: 合併天象時間表

| Test name                     | Scenario       | Assertion                                                        | Why first | Tier |
| ----------------------------- | -------------- | ---------------------------------------------------------------- | --------- | ---- |
| `full_moon_links_to_its_date` | 滿月連到那一天 | 台北 2027 年 2 月的滿月連到 2 月 21 日；跨年的滿月依城市當地日期 | 連結改變  | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
