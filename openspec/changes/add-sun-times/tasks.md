# Tasks: add-sun-times

## 1. 計算

- [ ] 1.1 RED: write tests `sun_times_match_usno`, `sun_times_match_astronomy_engine`, `phases_are_contiguous`, `summer_night_without_darkness`
- [ ] 1.2 GREEN: `lib/astronomy/sun-times.ts`
- [ ] 1.3 RED: write tests `year_extremes_match_reference`, `clock_jumps_with_daylight_saving`, `sun_date_falls_back_to_today`
- [ ] 1.4 GREEN: 整年的極值與日期解析；時差查詢移到共用層
- [ ] 1.5 RED: write tests `tonight_times_are_whole_minutes`, `sun_page_matches_other_pages`
- [ ] 1.6 GREEN: 首頁、行星、觀星天氣與銀河的時刻四捨五入到分

## 2. 頁面

- [ ] 2.1 RED: write tests `answer_follows_the_time_of_day`, `answer_for_other_dates_has_no_countdown`, `phases_explain_first_light`, `sun_path_faces_the_right_way`, `month_table_lists_every_day`
- [ ] 2.2 GREEN: `/sun` 路由、答案、太陽路徑、一天的光線、整年的圖、當月時刻表、常見問題與來源；日期控制項移到共用層
- [ ] 2.3 RED: write tests `sun_page_changes_date_and_city`, `sun_answer_is_in_the_first_screen`, `year_chart_works_with_keyboard`, `home_links_to_sun_times`
- [ ] 2.4 GREEN: 導覽、網站地圖、首頁連結與互動
- [ ] 2.5 VERIFY: 亮色、暗色、夜視、手機與桌機；320px 沒有水平捲動

## 3. 對外

- [ ] 3.1 RED: write tests `sun_api_returns_times`, `sun_api_rejects_invalid_date`
- [ ] 3.2 GREEN: 公開 API 與 MCP、開發者頁的說明
- [ ] 3.3 分享圖
