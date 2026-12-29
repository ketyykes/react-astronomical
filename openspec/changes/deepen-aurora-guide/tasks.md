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
