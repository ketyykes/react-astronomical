# Tasks: deepen-aurora-guide

## 1. 判斷與資料

- [x] 1.1 18 個地點與地磁緯度；`scripts/generate-aurora-climate.ts` 產生 `climate.json`
- [x] 1.2 RED: write tests `needed_kp_matches_official_tables`, `season_matches_the_official_one`
- [x] 1.3 GREEN: 極光帶的距離與需要的 Kp
- [x] 1.4 RED: write tests `nowcast_reads_the_latest_estimate`, `warnings_keep_the_latest_of_each_level`
- [x] 1.5 GREEN: 即時推估與預警
- [x] 1.6 RED: write tests `chance_follows_the_auroral_oval`, `clouds_override_the_aurora`, `chance_is_none_without_darkness`, `chance_uses_active_warnings`, `nights_include_clouds`
- [x] 1.7 GREEN: 每一晚的雲量與結論

## 2. 頁面

- [x] 2.1 RED: write tests `first_screen_answers_tonight`, `activity_mentions_recent_peak_and_warning`
- [x] 2.2 GREEN: 第一個畫面、地點選單與地磁活動
- [x] 2.3 RED: write tests `months_name_the_clearest_ones`, `place_table_lists_every_place`, `aurora_faq_answers_first`
- [x] 2.4 GREEN: 幾月去最好、地點比較、三晚的雲量、常見問題與來源
- [x] 2.5 RED: write tests `map_names_do_not_overlap`, `place_shows_next_nights_in_local_time`
- [x] 2.6 GREEN: 地圖的名稱與互動
- [x] 2.7 VERIFY: 亮色、暗色、夜視、手機與桌機；320px 沒有水平捲動

## 3. 對外

- [x] 3.1 RED: write tests `aurora_api_matches_the_page`
- [x] 3.2 GREEN: 公開 API 與 MCP、開發者頁的說明
- [x] 3.3 分享圖與描述

## 4. 審查後的修正

- [x] 4.1 RED: write tests `best_stretch_compares_kp_and_clouds_hour_by_hour`, `chance_needs_enough_of_a_forecast`, `live_estimate_counts_for_the_current_period`, `dim_aurora_lowers_the_chance`
- [x] 4.2 GREEN: 逐小時比對 Kp 與雲量；以整數 Kp 判斷；很暗時少一級
- [x] 4.3 RED: write tests `nowcast_survives_the_start_of_a_new_period`, `best_months_are_dark_and_clear`, `longest_night_uses_unrounded_hours`
- [x] 4.4 GREEN: 「現在」的推估、最好的月份與最近 30 年的磁暴
- [x] 4.5 RED: write tests `answer_names_the_best_hours`, `answer_moves_on_before_dawn`, `answer_explains_missing_forecasts`, `map_names_are_readable`, `navigation_fits_enlarged_text`
- [x] 4.6 GREEN: 第一個畫面、三晚、比較表、地圖名稱與字級放大
- [x] 4.7 公開 API、英文分享圖；e2e 換成 3、5、6、8 月的日期也通過

## 5. 第二輪審查後的修正

- [x] 5.1 RED: write tests `answer_treats_warnings_as_possible`, `answer_mentions_moonlight_in_the_best_hours`, `scandinavian_places_share_the_same_offset`，並補上雲量界線、短暫磁暴、快天亮的邊緣情形
- [x] 5.2 GREEN: 挑最好的一段、預警最多是有機會、雲量涵蓋以整晚計算、月光只看最好的時段
- [x] 5.3 用語：月面照亮、天已經黑了、每一級 Kp 的極光帶位置

## 6. 第三輪審查後的修正

- [x] 6.1 RED: write tests `best_stretch_knows_its_moonlight`, `display_kp_agrees_with_storm_scale`，並補上預警只到前半夜、涵蓋不到一半、快天亮與已達到預警的情形
- [x] 6.2 GREEN: 時段改以明確的等級比較；月光由月出月落推算；推估只取代目前 3 小時的預警
- [x] 6.3 VERIFY: 6,000 組隨機的 Kp、雲量、預警與時刻，結論、時段與數字沒有互相矛盾
