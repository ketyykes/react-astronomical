# Test Plan: deepen-aurora-guide

## aurora-forecast

### Requirement: 今晚的結論

| Test name                                                                                         | Scenario                                   | Assertion                                                              | Why first                  | Tier |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------- | -------------------------- | ---- |
| `chance_follows_the_auroral_oval`                                                                 | 極光帶在頭頂、地磁平靜、離極光帶太遠       | 黃刀鎮 Kp 3 與 1、皇后鎮 Kp 2、5、7 的等級與距離                       | 結論的核心                 | unit |
| `best_stretch_compares_kp_and_clouds_hour_by_hour`                                                | Kp 高的時候多雲、只有一段放晴              | Kp 5 時全陰、放晴時 Kp 剩 1.67 是被雲擋住；放晴不到 2 小時不寫很有機會 | 分開判斷會太樂觀           | unit |
| `answer_treats_warnings_as_possible`                                                              | 生效中的預警、預警有效但實際平靜           | 班夫只有預警時寫有機會，附上現在的 Kp；沒有預警時機會很小              | 預警不等於會發生           | unit |
| `best_stretch_knows_its_moonlight`                                                                | 極光帶在頭頂                               | 最好的一段裡月亮在不在天上，和逐分鐘的仰角相同                         | 長夜裡月亮可能只出現兩小時 | unit |
| `answer_mentions_moonlight_in_the_best_hours`                                                     | 極光帶在頭頂                               | 月落之後才放晴時寫沒有月光；半月不寫會蓋過極光                         | 月光要對時間               | unit |
| `clouds_override_the_aurora`                                                                      | 整晚多雲                                   | Kp 4 但每小時都 70% 以上是被雲擋住；沒有雲量時最多有機會               | 雲後面看不到               | unit |
| `chance_needs_enough_of_a_forecast`                                                               | 預報只涵蓋一小部分                         | Kp 或雲量涵蓋不到一半時不下結論                                        | 第三晚常見                 | unit |
| `live_estimate_counts_for_the_current_period`                                                     | 生效中的預警                               | 即時推估只用在目前的 3 小時                                            | 不能套用到整晚             | unit |
| `answer_names_the_best_hours`、`answer_moves_on_before_dawn`、`answer_explains_missing_forecasts` | 只有一段放晴、預報只涵蓋一小部分、永晝     | 第一個畫面的時段、改答下一晚、取不到資料的說明                         | 第一個畫面                 | unit |
| `dim_aurora_lowers_the_chance`                                                                    | 地磁平靜                                   | 同樣距離時 Kp 2 以下少一級，Kp 愈高機會不會變少                        | 太暗時不能寫有機會         | unit |
| `chance_is_none_without_darkness`                                                                 | 永晝                                       | 特羅姆瑟 6 月是看不到，沒有 Kp 與雲量                                  | 最容易誤導                 | unit |
| `chance_uses_active_warnings`                                                                     | 生效中的預警                               | 預報 2、預警 5 時用 5；預警在天黑前結束則不用                          | 三天預報跟不上突然的變化   | unit |
| `first_screen_answers_tonight`                                                                    | 極光帶在頭頂、地磁平靜、離極光帶太遠、永晝 | 標題、結論與理由的文字，中英文；第一段寫台灣看不到                     | 第一個畫面                 | unit |

### Requirement: 幾月去最好

| Test name                                                     | Scenario                 | Assertion                                                      | Why first                | Tier |
| ------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------- | ------------------------ | ---- |
| `season_matches_the_official_one`                             | 和官方的季節相符         | 費爾班克斯和 8/21–4/21 相差 3 天以內；每個地點 12 個月都有數字 | 門檻是否合理             | unit |
| `best_months_are_dark_and_clear`、`months_name_the_best_ones` | 黃刀鎮、和官方的建議相符 | 12 到 3 月、羅瓦涅米 3 與 9 月；文字裡的「每六天」和資料一致   | 適合的月份是主要的新內容 | unit |
| `longest_night_uses_unrounded_hours`                          | 黃刀鎮                   | 班夫的夜在 12 月最長                                           | 取整後會選到 1 月        | unit |

### Requirement: 地點比較

| Test name                           | Scenario  | Assertion                                                          | Why first        | Tier |
| ----------------------------------- | --------- | ------------------------------------------------------------------ | ---------------- | ---- |
| `needed_kp_matches_official_tables` | 需要的 Kp | 荷巴特 3、5、7；黃刀鎮 0、0、3；和 NOAA、澳洲氣象局的數字相符      | 結論與表格共用   | unit |
| `place_table_lists_every_place`     | 需要的 Kp | 18 個地點、國家、最好的月份、期間、雲量與兩個 Kp；城市清單沒有增加 | 地點只加在極光頁 | unit |

### Requirement: 目前與三天預報

| Test name                                    | Scenario                   | Assertion                                                     | Why first              | Tier |
| -------------------------------------------- | -------------------------- | ------------------------------------------------------------- | ---------------------- | ---- |
| `nowcast_reads_the_latest_estimate`          | 剛有較強的活動             | 最後一筆、過去 6 小時最高；超過 30 分鐘視為過舊，改用三天預報 | 修正「目前」寫錯的問題 | unit |
| `nowcast_survives_the_start_of_a_new_period` | 剛有較強的活動             | 08:59 是 3.67、09:00 重新累積時仍是 3.67                      | 真實資料每 3 小時歸零  | unit |
| `warnings_keep_the_latest_of_each_level`     | 剛有較強的活動、預警已取消 | 一般、延長、取消三種訊息；過期的不列                          | 訊息格式不一致         | unit |
| `activity_mentions_recent_peak_and_warning`  | 剛有較強的活動、平靜、磁暴 | 「現在」一段的文字，中英文                                    | 文字要寫對             | unit |
| `kp_chart_separates_observed_and_forecast`   | 已發生與預報               | 既有的測試，改為新的標題                                      | 不能壞掉               | e2e  |

### Requirement: 極光機率地圖

| Test name                                            | Scenario               | Assertion                                                                                     | Why first               | Tier      |
| ---------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------- | ----------------------- | --------- |
| `aurora_map_switches_hemisphere`                     | 查看北半球、切換南半球 | 既有的測試                                                                                    | 不能壞掉                | e2e       |
| `map_names_do_not_overlap`、`map_names_are_readable` | 查看北半球             | 選每一個地點時，名稱互不重疊、不蓋住任何圓點，所選的一定有名稱；瀏覽器裡以 320 到 1280px 確認 | 斯堪地那維亞有 7 個地點 | unit、e2e |

### Requirement: 地點與夜晚

| Test name                               | Scenario             | Assertion                                        | Why first  | Tier |
| --------------------------------------- | -------------------- | ------------------------------------------------ | ---------- | ---- |
| `nights_include_clouds`                 | 超出雲量預報         | 每晚的雲量、最少的時段，以及只涵蓋一部分時的說明 | 新增的條件 | unit |
| `place_shows_next_nights_in_local_time` | 選擇地點、永晝、極夜 | 由選單與比較表選地點；時刻是當地時間             | 主要操作   | e2e  |

### Requirement: 說明與來源

| Test name                     | Scenario       | Assertion                             | Why first    | Tier |
| ----------------------------- | -------------- | ------------------------------------- | ------------ | ---- |
| `aurora_faq_answers_first`    | 台灣看不看得到 | 每一題的第一句就是答案，附來源        | 常被查的問題 | unit |
| `aurora_api_matches_the_page` | 台灣看不看得到 | 公開 API 的結論、預警、季節與頁面相同 | 對外的契約   | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
