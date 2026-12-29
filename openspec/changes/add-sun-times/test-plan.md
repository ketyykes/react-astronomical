# Test Plan: add-sun-times

## sun-times

### Requirement: 任何一天的日出日落

| Test name                          | Scenario             | Assertion                                                                           | Why first                  | Tier |
| ---------------------------------- | -------------------- | ----------------------------------------------------------------------------------- | -------------------------- | ---- |
| `sun_times_match_usno`             | 與美國海軍天文台相符 | 台北四天的日出、日落、過中天與民用曙暮光相同到分                                    | 官方數值，不依賴任何函式庫 | unit |
| `sun_times_match_astronomy_engine` | 與既有的天文計算相符 | 14 個城市、1900 到 2100 年抽樣，與 Astronomy Engine 相差不到 2 秒；有沒有發生也相同 | 公式要在整個範圍內正確     | unit |
| `invalid_dates_fall_back_to_today` | 日期無效             | 缺少、不存在、超出範圍 → 今天；1900-01-01 與 2100-12-31 可用                        | 網址可能被改壞             | unit |
| `sun_page_changes_date_and_city`   | 換日期與城市         | 前後一天、日期欄位、城市都更新時刻與網址；停用 JavaScript 時以表單送出              | 主要操作                   | e2e  |

### Requirement: 第一個畫面的答案

| Test name                                        | Scenario                             | Assertion                                              | Why first      | Tier |
| ------------------------------------------------ | ------------------------------------ | ------------------------------------------------------ | -------------- | ---- |
| `answer_follows_the_time_of_day`                 | 白天造訪、日落之後造訪、日出之前造訪 | 三個時刻的句子與剩下的時間，中英文                     | 結論要跟著時間 | unit |
| `answer_for_other_dates_has_no_countdown`        | 看其他日期                           | 2027-06-21 有時刻與白天長度，沒有「還有」              | 避免誤導       | unit |
| `sun_answer_is_in_the_first_screen`              | 第一個畫面的答案                     | 390×844 時日出與日落都在第一個畫面內                   | 設計目標       | e2e  |
| `page_left_open_overnight_moves_to_the_next_day` | 開著頁面過了午夜                     | 時鐘快轉 24 小時後，日期欄位換到隔天，標題仍是「今天」 | 結論不可過時   | e2e  |

### Requirement: 一天的光線

| Test name                                | Scenario           | Assertion                                            | Why first                | Tier |
| ---------------------------------------- | ------------------ | ---------------------------------------------------- | ------------------------ | ---- |
| `phases_are_contiguous`                  | 清晨的順序         | 各城市抽樣：各個時刻依序排列，日出與日落在黃金時刻內 | 時間帶與清單共用         | unit |
| `light_moments_are_listed_in_order`      | 清晨的順序         | 台北 2027-01-01 清晨六個時刻與名稱，傍晚順序相反     | 畫面上的文字要和計算一致 | unit |
| `phases_explain_first_light`             | 第一道曙光         | 民用曙光的說明含「第一道曙光」與時刻                 | 台灣讀者最常問的詞       | unit |
| `summer_night_without_darkness`          | 夏季高緯度沒有全黑 | 倫敦 2027-06-21 沒有天文曙光，文字說明整夜不會全黑   | 不可顯示錯誤的時刻       | unit |
| `short_darkness_around_midnight_is_kept` | 夏季高緯度沒有全黑 | 倫敦 2028-07-20 只在午夜前後全黑約半小時，仍有時刻   | 交界的日子容易誤判       | unit |
| `light_band_follows_the_moments`         | 清晨的順序         | 時間帶每一段的起訖和清單的時刻相同；倫敦夏至沒有黑夜 | 圖與文字要一致           | unit |

### Requirement: 太陽走過的路徑

| Test name                                  | Scenario           | Assertion                                                                                                | Why first        | Tier |
| ------------------------------------------ | ------------------ | -------------------------------------------------------------------------------------------------------- | ---------------- | ---- |
| `sun_path_faces_the_right_way`             | 冬天的台北、南半球 | 台北 1/1 由 115 度升起、245 度落下，中午在南方 42 度；雪梨 6/21 中午在北方 33 度；圖上座標的左右上下相符 | 方位錯誤最難發現 | unit |
| `chart_shows_where_the_sun_is_now`         | 冬天的台北         | 白天畫出太陽現在的位置，日落後與其他日期不畫                                                             | 規格的 MUST      | unit |
| `noon_direction_depends_on_the_hemisphere` | 南半球             | 圖說的中午方向：台北南方、雪梨北方、新加坡隨季節改變                                                     | 容易寫反         | unit |

### Requirement: 一整年的日出日落

| Test name                               | Scenario           | Assertion                                                                              | Why first              | Tier |
| --------------------------------------- | ------------------ | -------------------------------------------------------------------------------------- | ---------------------- | ---- |
| `year_extremes_match_reference`         | 最早的日落不在冬至 | 台北、雪梨、倫敦 2027 年六個極值的日期與時刻，和以 Astronomy Engine 逐日計算的結果相同 | 容易被日光節約時間影響 | unit |
| `clock_jumps_with_daylight_saving`      | 日光節約時間       | 倫敦 2027-03-28 的日出比前一天晚約 58 分鐘                                             | 圖要用當時的時鐘       | unit |
| `year_chart_steps_at_clock_changes`     | 日光節約時間       | 圖上調整時鐘的前後兩天都有點，畫成一階                                                 | 斜線會誤導             | unit |
| `year_matches_each_day`                 | 日光節約時間       | 三個城市整年的日出、日落與全黑，和單日的計算相同到分                                   | 兩條路徑要一致         | unit |
| `clock_changes_are_found_in_every_year` | 日光節約時間       | 1971 年的倫敦與雪梨、1945 與 1974 年的香港都有說明                                     | 早年的調整日期不固定   | unit |
| `year_chart_works_with_keyboard`        | 用鍵盤選日期       | 方向鍵、PageUp、Home 與滑鼠點選都更新日期與時刻                                        | 無障礙                 | e2e  |

### Requirement: 當月時刻表

| Test name                               | Scenario   | Assertion                                            | Why first          | Tier |
| --------------------------------------- | ---------- | ---------------------------------------------------- | ------------------ | ---- |
| `month_table_lists_every_day`           | 列出一個月 | 2027 年 1 月 31 天，首尾兩天的時刻；選擇的日子有標示 | 數值與結論一致     | unit |
| `month_links_keep_the_day_and_the_city` | 列出一個月 | 前後月份的連結保留城市；沒有那一天的月份用月底       | 換月份不可遺失條件 | unit |

### Requirement: 可被找到與引用

| Test name                      | Scenario           | Assertion                               | Why first  | Tier |
| ------------------------------ | ------------------ | --------------------------------------- | ---------- | ---- |
| `sun_api_returns_times`        | 公開 API           | 2027-01-01 台北的欄位與數值；MCP 可呼叫 | 對外的契約 | unit |
| `sun_api_rejects_invalid_date` | 日期超出範圍的 API | 400 與可用範圍                          | 對外的契約 | unit |

## tonight-sky

### Requirement: 日月時刻與月相

| Test name                             | Scenario                               | Assertion                                                                                                    | Why first              | Tier |
| ------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------- | ---- |
| `tonight_times_are_whole_minutes`     | 台北的日落時刻、夏季高緯度沒有天文暗夜 | 各城市的日出日落、曙暮光、月出月落都是整分；台北 2026-12-29 日落 17:14、隔天日出 06:38                       | 四捨五入，不是捨去     | unit |
| `sun_page_matches_other_pages`        | 台北的日落時刻                         | 2026 到 2028 年抽樣：新頁面與 `getTonight()`、`getPlanetNight()`、觀星天氣最多差 1 分鐘，且 99% 以上完全相同 | 同一個時刻在各頁要一致 | unit |
| `reports_moon_phase_and_illumination` | 月相                                   | 既有測試維持通過                                                                                             | 既有行為               | unit |
| `night_band_is_decorative`            | 時間帶為輔助圖形                       | 既有測試維持通過                                                                                             | 既有行為               | e2e  |
| `home_links_to_sun_times`             | 查其他日期                             | 東京首頁的連結開啟 `/sun?city=tokyo`                                                                         | 互連                   | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
