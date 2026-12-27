# Tasks: add-meteor-moon-calendar

## 1. 流星雨計算

- [x] 1.1 RED: write tests `peak_time_matches_published_forecast`, `next_peak_crosses_year_boundary`
- [x] 1.2 GREEN: 新增流星雨參數表與極大時刻計算
- [x] 1.3 RED: write tests `rate_is_zero_when_radiant_is_down`, `moonlight_lowers_expected_rate`, `taipei_geminids_best_window`
- [x] 1.4 GREEN: 新增城市觀賞條件計算

## 2. 月相頁

- [x] 2.1 RED: write tests `next_full_moon_matches_reference`, `month_calendar_has_every_day`, `invalid_month_falls_back_to_current`
- [x] 2.2 GREEN: 新增月相與月曆計算
- [x] 2.3 RED: write tests `moon_disc_flips_in_southern_hemisphere`, `month_navigation_keeps_city`
- [x] 2.4 GREEN: 新增 `/moon` 頁面與月面圖形元件，登錄導覽與公開頁面

## 3. 流星雨頁面

Depends on: §1, §2

- [x] 3.1 RED: write tests `meteor_list_answers_next_shower`, `meteor_list_rows_are_complete`
- [x] 3.2 GREEN: 新增 `/meteor-showers` 列表頁，登錄導覽與公開頁面
- [x] 3.3 RED: write tests `shower_page_answers_when_to_watch`, `rate_chart_has_table_equivalent`, `unknown_shower_returns_404`
- [x] 3.4 GREEN: 新增流星雨專頁與每小時預估圖表

## 4. 天象時間表與行事曆

Depends on: §3

- [ ] 4.1 RED: write tests `events_are_sorted_by_time`, `events_exclude_eclipses_not_visible`, `events_include_mars_opposition`, `full_moon_links_to_its_month`
- [ ] 4.2 GREEN: 新增 `getUpcomingEvents()`
- [ ] 4.3 RED: write tests `calendar_feed_is_valid_ics`, `calendar_uids_are_stable`
- [ ] 4.4 GREEN: 新增 `/calendar.ics`
- [ ] 4.5 RED: write tests `home_lists_five_upcoming_events`, `home_links_to_calendar_subscription`
- [ ] 4.6 GREEN: 首頁新增「接下來的天象」與訂閱連結
