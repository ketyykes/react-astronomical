# Tasks: add-sun-times

## 1. 計算

- [x] 1.1 RED: write tests `sun_times_match_usno`, `sun_times_match_astronomy_engine`, `phases_are_contiguous`, `summer_night_without_darkness`
- [x] 1.2 GREEN: `lib/astronomy/sun-times.ts`
- [x] 1.3 RED: write tests `year_extremes_match_reference`, `clock_jumps_with_daylight_saving`
- [x] 1.4 GREEN: 整年的極值；時差查詢移到共用層
- [x] 1.5 RED: write tests `tonight_times_are_whole_minutes`, `sun_page_matches_other_pages`
- [x] 1.6 GREEN: 首頁、行星、觀星天氣與銀河的時刻四捨五入到分

## 2. 頁面

- [x] 2.1 RED: write tests `answer_follows_the_time_of_day`, `answer_for_other_dates_has_no_countdown`, `phases_explain_first_light`, `sun_path_faces_the_right_way`, `month_table_lists_every_day`
- [x] 2.2 GREEN: `/sun` 路由、答案、太陽路徑、一天的光線、整年的圖、當月時刻表、常見問題與來源；日期控制項移到共用層
- [x] 2.3 RED: write tests `sun_page_changes_date_and_city`, `sun_answer_is_in_the_first_screen`, `year_chart_works_with_keyboard`, `home_links_to_sun_times`
- [x] 2.4 GREEN: 導覽、網站地圖、首頁連結與互動
- [x] 2.5 VERIFY: 亮色、暗色、夜視、手機與桌機；320px 沒有水平捲動

## 3. 對外

- [x] 3.1 RED: write tests `sun_api_returns_times`, `sun_api_rejects_invalid_date`
- [x] 3.2 GREEN: 公開 API 與 MCP、開發者頁的說明
- [x] 3.3 分享圖

## 4. 審查後修正

- [x] 4.1 城市選單不留下網址的 `#`；星座的最佳時刻用取整後的時刻計算；倫敦交界日的全黑
- [x] 4.2 「今天」跟著當地日期；補上時間帶、整年圖、月份連結、無效日期等測試；測試不再依賴今年
- [x] 4.3 寫出曙暮光的度數與天黑的時刻；窄版時刻表不折行；換日期時通知螢幕報讀器
