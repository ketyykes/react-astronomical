# Tasks: add-eclipse-guide

## 1. 日月食資料目錄

- [x] 1.1 RED: write tests `catalog_matches_known_total_solar_eclipse`, `catalog_matches_known_total_lunar_eclipse`, `solar_visibility_ignores_phases_below_horizon`, `committed_data_matches_builder`
- [x] 1.2 GREEN: 新增目錄產生邏輯、產生程式與 `eclipse-data.json`
- [x] 1.3 RED: write tests `next_visible_solar_eclipse_from_taipei`, `next_visible_solar_eclipse_from_london`
- [x] 1.4 GREEN: 新增 `eclipses.server.ts` 的查詢函式

## 2. 日月食列表頁

Depends on: §1

- [x] 2.1 RED: write tests `eclipse_list_answers_next_visible_eclipse`, `eclipse_list_shows_visibility_as_text`, `visible_only_filter_is_shareable`, `eclipse_faq_is_in_server_html`
- [x] 2.2 GREEN: 將城市選單移到共用元件，新增 `/eclipses` 頁面、語系檔與公開頁面登錄

## 3. 主導覽

Depends on: §2

- [x] 3.1 RED: write tests `navigation_marks_current_section`, `navigation_fits_small_screen`, `navigation_keeps_city`
- [x] 3.2 GREEN: 新增導覽項目定義與頁首導覽

## 4. 日月食專頁與模擬

Depends on: §2

- [x] 4.1 RED: write tests `eclipse_page_opens_by_slug`, `unknown_eclipse_slug_returns_404`, `sitemap_includes_eclipse_pages`, `eclipse_page_shows_local_times_for_visible_city`, `eclipse_page_explains_when_not_visible`, `lunar_eclipse_lists_all_contacts`, `solar_eclipse_page_warns_about_eye_safety`, `lunar_eclipse_page_says_naked_eye_is_safe`
- [x] 4.2 GREEN: 新增 `/eclipses/<slug>` 專頁並納入 sitemap
- [x] 4.3 RED: write tests `simulation_frames_follow_city_view`, `simulation_falls_back_to_greatest_eclipse`
- [x] 4.4 GREEN: 新增 `eclipse-simulation.server.ts` 產生影格並由專頁 loader 提供
- [x] 4.5 RED: write tests `slider_updates_time_and_coverage`, `play_button_advances_and_stops`, `simulation_starts_at_maximum_without_autoplay`, `corona_appears_only_during_totality`
- [x] 4.6 GREEN: 新增食相模擬元件
