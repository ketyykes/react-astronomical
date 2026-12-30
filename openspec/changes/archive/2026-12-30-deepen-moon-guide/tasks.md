# Tasks: deepen-moon-guide

## 1. 計算與資料

- [x] 1.1 `scripts/generate-moon-phases.ts` 與 `scripts/generate-lunar-years.ts` 產生資料
- [x] 1.2 RED: write tests `moon_times_match_almanac`, `moon_phase_matches_engine`, `lunar_dates_match_observatory`, `moon_quarters_match_almanac`, `supermoons_match_published_list`
- [x] 1.3 GREEN: 月球位置、月出月落、農曆、朔弦望與滿月
- [x] 1.4 整年天象、首頁與訂閱的行事曆改用同一份滿月時刻，並連到那一天

## 2. 月相頁

- [x] 2.1 RED: write tests `night_visibility_answers_first`, `month_lists_rise_and_set_by_date`
- [x] 2.2 GREEN: 開頭的結論、選日期、月面與數字
- [x] 2.3 GREEN: 月曆的農曆與連結、每天的月出月落、常見問題與來源
- [x] 2.4 RED/GREEN: `selected_date_is_shareable`, `calendar_day_opens_that_date`

## 3. 年份頁

- [x] 3.1 RED: write tests `year_lists_every_full_moon`, `mid_autumn_statistics_are_current`
- [x] 3.2 GREEN: 滿月表、新月表、藍月、最大與最小的比較圖、說明
- [x] 3.3 RED/GREEN: `full_moon_year_is_linked_and_indexed`

## 4. 對外

- [x] 4.1 RED: write tests `moon_api_matches_the_page`
- [x] 4.2 GREEN: 公開 API 與 MCP（`moon` 可以選日期、新增 `full-moons`）、網站地圖
- [x] 4.3 VERIFY: 亮色、暗色、夜視、手機與桌機；320px 與字級放大沒有水平捲動
