# Tasks: add-planet-guide

## 1. 行星計算與大事資料

- [ ] 1.1 RED: write tests `planet_nights_match_tonight`, `planet_windows_meet_visibility_rules`, `hidden_planet_has_reason`, `opposition_night_is_all_night`
- [ ] 1.2 GREEN: 新增 `planets.server.ts` 的當夜可見時段計算
- [ ] 1.3 RED: write tests `planet_events_match_reference`, `conjunction_separations_match_reference`, `conjunction_near_sun_is_not_visible`, `planet_events_cover_coming_years`
- [ ] 1.4 GREEN: 新增產生腳本、靜態資料與當地可見性計算

## 2. 行星頁

Depends on: §1

- [ ] 2.1 RED: write tests `planets_page_answers_tonight`, `planets_follow_selected_city`, `planet_faq_has_answers_and_sources`
- [ ] 2.2 GREEN: 新增 `/planets` 頁面、一年大事與問答，登錄導覽與公開頁面
- [ ] 2.3 RED: write tests `timeline_bars_match_table`, `timeline_marks_current_time`
- [ ] 2.4 GREEN: 新增整夜時間軸

## 3. 合併時間表與公開 API

Depends on: §1

- [ ] 3.1 RED: write test `events_include_visible_planet_events`
- [ ] 3.2 GREEN: 合併時間表、首頁預告與行事曆納入行星事件
- [ ] 3.3 RED: write test `planets_endpoint_returns_all_planets`
- [ ] 3.4 GREEN: 資源登錄表新增行星，更新說明頁文字
