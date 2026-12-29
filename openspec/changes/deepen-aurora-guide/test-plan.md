# Test Plan: deepen-aurora-guide

## aurora-forecast

### Requirement: 今晚的結論

| Test name                         | Scenario                                   | Assertion                                                        | Why first                | Tier |
| --------------------------------- | ------------------------------------------ | ---------------------------------------------------------------- | ------------------------ | ---- |
| `chance_follows_the_auroral_oval` | 極光帶在頭頂、地磁平靜、離極光帶太遠       | 黃刀鎮 Kp 3 與 1、皇后鎮 Kp 2、5、7 的等級與距離                 | 結論的核心               | unit |
| `clouds_override_the_aurora`      | 整晚多雲                                   | Kp 4 但每小時都 70% 以上是被雲擋住；沒有雲量時保留等級並標示未知 | 雲後面看不到             | unit |
| `chance_is_none_without_darkness` | 永晝                                       | 特羅姆瑟 6 月是看不到，沒有 Kp 與雲量                            | 最容易誤導               | unit |
| `chance_uses_active_warnings`     | 生效中的預警                               | 預報 2、預警 5 時用 5；預警在天黑前結束則不用                    | 三天預報跟不上突然的變化 | unit |
| `first_screen_answers_tonight`    | 極光帶在頭頂、地磁平靜、離極光帶太遠、永晝 | 標題、結論與理由的文字，中英文；第一段寫台灣看不到               | 第一個畫面               | unit |

### Requirement: 幾月去最好

| Test name                         | Scenario         | Assertion                                                      | Why first                | Tier |
| --------------------------------- | ---------------- | -------------------------------------------------------------- | ------------------------ | ---- |
| `season_matches_the_official_one` | 和官方的季節相符 | 費爾班克斯和 8/21–4/21 相差 3 天以內；每個地點 12 個月都有數字 | 門檻是否合理             | unit |
| `months_name_the_clearest_ones`   | 黃刀鎮           | 期間是 8 月中到 4 月底，雲最少的是 3 月與 2 月                 | 適合的月份是主要的新內容 | unit |

### Requirement: 地點比較

| Test name                           | Scenario  | Assertion                                                     | Why first        | Tier |
| ----------------------------------- | --------- | ------------------------------------------------------------- | ---------------- | ---- |
| `needed_kp_matches_official_tables` | 需要的 Kp | 荷巴特天邊 3、頭頂 7；黃刀鎮 0；和 NOAA、澳洲氣象局的數字相符 | 結論與表格共用   | unit |
| `place_table_lists_every_place`     | 需要的 Kp | 18 個地點、國家、期間、雲最少的月份與連結；城市清單沒有增加   | 地點只加在極光頁 | unit |

### Requirement: 目前與三天預報

| Test name                                   | Scenario                   | Assertion                                                     | Why first              | Tier |
| ------------------------------------------- | -------------------------- | ------------------------------------------------------------- | ---------------------- | ---- |
| `nowcast_reads_the_latest_estimate`         | 剛有較強的活動             | 最後一筆、過去 6 小時最高；超過 30 分鐘視為過舊，改用三天預報 | 修正「目前」寫錯的問題 | unit |
| `warnings_keep_the_latest_of_each_level`    | 剛有較強的活動、預警已取消 | 一般、延長、取消三種訊息；過期的不列                          | 訊息格式不一致         | unit |
| `activity_mentions_recent_peak_and_warning` | 剛有較強的活動、平靜、磁暴 | 「現在」一段的文字，中英文                                    | 文字要寫對             | unit |
| `kp_chart_separates_observed_and_forecast`  | 已發生與預報               | 既有的測試，改為新的標題                                      | 不能壞掉               | e2e  |

### Requirement: 極光機率地圖

| Test name                        | Scenario               | Assertion                                                      | Why first               | Tier |
| -------------------------------- | ---------------------- | -------------------------------------------------------------- | ----------------------- | ---- |
| `aurora_map_switches_hemisphere` | 查看北半球、切換南半球 | 既有的測試                                                     | 不能壞掉                | e2e  |
| `map_names_do_not_overlap`       | 查看北半球             | 選每一個地點時，320 與 1280px 的名稱互不重疊，所選的一定有名稱 | 斯堪地那維亞有 7 個地點 | e2e  |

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
