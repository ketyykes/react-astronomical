# Tasks: add-mars-guide

## 1. 火星天文計算

- [x] 1.1 RED: write tests `next_opposition_matches_reference`, `launch_windows_repeat_every_26_months`, `orbit_samples_match_distance_at_opposition`
- [x] 1.2 GREEN: 新增 `mars.server.ts` 的此刻資訊、衝、發射窗口與軌道取樣

## 2. 火星換算

- [x] 2.1 RED: write tests `mars_weight_uses_gravity_ratio`, `mars_age_counts_martian_years`, `mars_time_matches_known_instant`
- [x] 2.2 GREEN: 新增 `mars-units.ts` 的重力、火星年與協調火星時換算

## 3. 火星頁

Depends on: §1, §2

- [x] 3.1 RED: write tests `mars_page_answers_distance_and_delay`, `launch_window_is_marked_as_estimate`, `mars_faq_has_answers_and_sources`, `mars_lists_next_five_oppositions`
- [x] 3.2 GREEN: 新增 `/mars` 頁面的即時資訊、發射窗口與問答，登錄導覽與公開頁面
- [x] 3.3 RED: write tests `orbit_slider_updates_date_and_distance`, `orbit_shortcuts_jump_to_key_dates`
- [x] 3.4 GREEN: 新增軌道圖元件
- [x] 3.5 RED: write tests `mars_calculator_shows_results`, `mars_calculator_rejects_invalid_input`, `mars_clock_ticks_silently`
- [x] 3.6 GREEN: 新增計算機與火星時鐘元件
