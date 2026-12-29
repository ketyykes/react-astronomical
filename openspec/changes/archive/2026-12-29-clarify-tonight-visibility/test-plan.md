# Test Plan: clarify-tonight-visibility

## stargazing-forecast

### Requirement: 觀星判斷

| Test name                                | Scenario               | Assertion                                                                                        | Why first                  | Tier |
| ---------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ | -------------------------- | ---- |
| `two_clear_hours`                        | 雲少的夜晚             | 既有測試維持通過：連續 2 小時低於 30% → 適合，時段與平均不變                                     | 既有行為不可改變           | unit |
| `window_excludes_cloudy_hours`           | 介於中間               | 98、68、55% → 時段從 68% 那一小時開始、平均不含 98%；連續低於 70% 達 2 小時的取平均最低的 2 小時 | 這次修正的核心             | unit |
| `short_clear_stretch_is_reported`        | 只有短暫放晴           | 100、84、6%（最後一段 43 分鐘）→ 看運氣，時段 43 分鐘、平均 6%                                   | 倫敦的實際案例             | unit |
| `last_minutes_before_dawn_do_not_count`  | 天亮前只剩幾分鐘放晴   | 85% 以上，最後 14 分鐘 34% → 不適合，最低雲量是 85%                                              | 紐約的實際案例             | unit |
| `first_minutes_after_dark_count`         | 剛天黑時還放晴         | 雪梨 21:13 天黑，21 點 64%、之後 100% → 看運氣，時段 21:13 到 22:00                              | 審查以真實預報找到的錯誤   | unit |
| `breaks_need_thirty_minutes`             | 只有短暫放晴、整晚多雲 | 放晴還剩 30 分鐘 → 看運氣；剩 29 分鐘 → 不適合，並記下多雲開始的整點                             | 門檻的邊界                 | unit |
| `hours_before_the_chart_do_not_count`    | 整晚多雲               | 新加坡 19:56 天黑，19 點 71%、之後 95% → 「都在 95% 以上」，與圖和逐時表一致                     | 判斷只用頁面列得出來的時間 | unit |
| `cloud_cover_is_rounded`                 | 雲少的夜晚、介於中間   | 29.4 → 29、29.5 → 30、69.5 → 70                                                                  | 畫面上的數字要和標準相符   | unit |
| `last_hours_before_dawn_are_marked`      | 天黑的時間快結束       | 離天亮 18 分鐘、雲量 10% → 看運氣；90% → 不適合                                                  | 避免因為太短而說錯         | unit |
| `overcast_night_is_poor`                 | 整晚多雲               | 全部 70% 以上 → 不適合，沒有時段                                                                 | 邊界                       | unit |
| `night_rating_mentions_moonlight`        | 月光明亮               | 既有測試維持通過                                                                                 | 既有行為                   | unit |
| `night_without_darkness_uses_lowest_sun` | 整晚不會天黑           | 既有測試維持通過                                                                                 | 既有行為                   | unit |

### Requirement: 今晚的結論

| Test name                               | Scenario                               | Assertion                                                                                                            | Why first                | Tier |
| --------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---- |
| `outlook_before_dark_follows_rating`    | 白天造訪而今晚要看運氣、今晚整晚陰天   | 三種等級 → 對應的結論、時段與雲量；不適合時沒有時段                                                                  | 最常見的造訪時間         | unit |
| `outlook_after_dark_uses_current_cloud` | 天色夠暗後雲多、天色夠暗後雲少         | 29、30、69、70% 的邊界 → 看得到、看運氣、看運氣、多半看不到；仍附上接下來雲最少的時段                                | 夜裡的答案               | unit |
| `outlook_text_after_dark`               | 現在雲少但接下來一直多雲               | 現在 37%、21:00 起都是 100% → 「21:00 起到天亮都是陰天」；中英文各種組合裡，現在的雲量不會低於「接下來都在多少以上」 | 審查以真實預報找到的矛盾 | unit |
| `outlook_is_over_after_dawn`            | 天快亮                                 | 天色夠暗的時段結束後、日出前 → 已結束，沒有任何「看得到」                                                            | 交接的時刻最容易出錯     | unit |
| `outlook_text_reads_well`               | 白天造訪而今晚要看運氣、天色夠暗後雲多 | 0 到 5 顆行星、三個階段、四種雲量的組合，中英文都沒有空括號、連續標點或未代入的變數                                  | 組合多，容易漏           | unit |
| `three_pages_share_one_conclusion`      | 三頁一致                               | 同一城市的三頁開頭文字相同，並連到 `/stargazing`                                                                     | 防止各寫各的             | e2e  |
| `pages_make_no_claim_without_weather`   | 沒有天氣資料                           | 三頁沒有結論，仍有在天上的行星或星座，狀態 200                                                                       | 來源常會失效             | e2e  |

## tonight-sky

### Requirement: 今晚可見的行星

| Test name                            | Scenario                     | Assertion                                                                                            | Why first      | Tier |
| ------------------------------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------- | -------------- | ---- |
| `lists_planets_visible_from_taipei`  | 列出符合條件的行星           | 既有測試維持通過                                                                                     | 既有行為       | unit |
| `excludes_planets_below_ten_degrees` | 排除看不到的行星             | 既有測試維持通過                                                                                     | 既有行為       | unit |
| `outlook_splits_planets_by_state`    | 天色夠暗後的狀態、時段剛結束 | 倫敦 2026-12-29 02:48 → 木星、火星在天上，土星已落下，金星 05:19 起；2026-12-28 23:30 → 土星已經太低 | 這次回報的錯誤 | unit |
| `planet_table_shows_window_or_state` | 天色夠暗後的狀態             | 找一個天色夠暗與一個還是白天的城市：表格分別列出狀態與時段；標題與說明不說「看得到」；320px 不溢出   | 畫面           | e2e  |

### Requirement: 可直接引用的文字摘要

| Test name                                  | Scenario                   | Assertion                                                        | Why first      | Tier |
| ------------------------------------------ | -------------------------- | ---------------------------------------------------------------- | -------------- | ---- |
| `outlook_names_planets_in_clearest_window` | 白天造訪                   | 台北 2026-12-29 11:00、04:00 起放晴 → 木星、火星、金星，不含土星 | 這次回報的錯誤 | unit |
| `outlook_gives_directions_after_dark`      | 半夜造訪                   | 倫敦 2026-12-29 02:48 → 木星在南方、火星在東南方                 | 夜裡的答案     | unit |
| `home_html_contains_tonight_summary`       | 不執行 JavaScript 也有答案 | HTML 有城市、日落、全黑、月相與在天上的行星，中英文皆是          | 改寫既有測試   | e2e  |
| `sky_chart_has_accessible_name`            | 星圖有替代文字             | 既有測試維持通過                                                 | 既有行為       | e2e  |

## planet-guide

### Requirement: 今晚的行星

| Test name                                   | Scenario                   | Assertion                                                                 | Why first      | Tier |
| ------------------------------------------- | -------------------------- | ------------------------------------------------------------------------- | -------------- | ---- |
| `planet_nights_match_tonight`               | 與首頁一致                 | 既有測試維持通過；狀態由 `planet_list_shows_cloud_and_state` 比對         | 防止兩頁不一致 | unit |
| `opposition_night_is_all_night`             | 衝的當晚整夜可見           | 既有測試維持通過：台北 2027-02-11 的木星為整夜                            | 既有行為       | unit |
| `hidden_planet_has_reason_without_darkness` | 整夜看不到                 | 既有測試維持通過                                                          | 既有行為       | unit |
| `planet_cloud_range_covers_its_window`      | 在天上時是陰天             | 時段內 77–100% → 77、100；預報少一小時 → 不提供                           | 數字要對       | unit |
| `planet_list_shows_cloud_and_state`         | 在天上時是陰天、與首頁一致 | 清單的雲量與 API 的逐時雲量相符；天色夠暗的城市有狀態，且與首頁的表格相同 | 畫面           | e2e  |

### Requirement: 行星頁

| Test name                            | Scenario       | Assertion                                                    | Why first    | Tier |
| ------------------------------------ | -------------- | ------------------------------------------------------------ | ------------ | ---- |
| `planets_page_answers_tonight`       | 開頭直接回答   | 沒有 JavaScript 也有結論、行星與時段；首段不提天王星與海王星 | 改寫既有測試 | e2e  |
| `planets_follow_selected_city`       | 切換城市       | 換城市後結論與清單改為該城市                                 | 擴充既有測試 | e2e  |
| `planet_faq_has_answers_and_sources` | 常見問題附來源 | 既有測試維持通過                                             | 既有行為     | e2e  |

## constellation-guide

### Requirement: 星座列表頁

| Test name                                     | Scenario                               | Assertion                                                                                        | Why first        | Tier |
| --------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------- | ---- |
| `constellation_list_groups_by_visibility`     | 今晚看得到                             | 開頭是結論，接著數量與容易認的；第一組標題是「今晚在天上的星座」                                 | 改寫既有測試     | e2e  |
| `night_highlights_are_still_up`               | 半夜造訪                               | 台北半夜 → 推薦的星座現在都在 25 度以上，不含天鵝座；不足三個時只列出符合的                      | 夜裡的答案       | unit |
| `highlights_fit_the_clearest_window`          | 推薦的星座配合雲最少的時段             | 台北 04:00 到 05:44 → 大熊座、獅子座、雙子座，時刻都在這段時間裡；整晚放晴時和沒有建議時段時相同 | 推薦要和結論一致 | unit |
| `cloudy_night_highlights_wait_for_the_window` | 推薦的星座配合雲最少的時段、半夜造訪   | 現在多半看不到、凌晨 4 點起雲較少 → 推薦那段時間的；要看運氣時仍說現在的                         | 推薦要和結論一致 | unit |
| `highlight_text_matches_its_period`           | 今晚看得到、推薦的星座配合雲最少的時段 | 沒有建議時段時附最高的時刻；雲最少的時段與現在附方向，中英文皆是                                 | 說法要對應依據   | unit |
| `constellation_filter_matches_names`          | 依名稱篩選                             | 既有測試維持通過                                                                                 | 既有行為         | e2e  |

## milky-way-guide

### Requirement: 今晚的答案

| Test name                            | Scenario               | Assertion                                                | Why first | Tier |
| ------------------------------------ | ---------------------- | -------------------------------------------------------- | --------- | ---- |
| `milky_way_answer_assumes_clear_sky` | 看得到                 | 可以看的夜晚，中英文第一句都以雲少為前提，並連到觀星預報 | 用詞      | unit |
| `milky_way_page_answers_tonight`     | 季節不對、月光、高緯度 | 既有測試維持通過                                         | 既有行為  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
