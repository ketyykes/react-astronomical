# Tasks: clarify-tonight-visibility

## 1. 雲最少的時段

- [x] 1.1 RED: write tests `window_excludes_cloudy_hours`, `short_clear_stretch_is_reported`, `last_minutes_before_dawn_do_not_count`, `overcast_night_is_poor`, `first_minutes_after_dark_count`, `breaks_need_thirty_minutes`, `last_hours_before_dawn_are_marked`
- [x] 1.2 GREEN: 修改 `rateSlots` 與最低雲量的計算
- [x] 1.3 REFACTOR: 更新 `/stargazing` 的判斷標準、API 與 MCP 的說明文字，改寫受影響的既有測試

## 2. 今晚的結論與首頁

Depends on: §1

- [x] 2.1 RED: write tests `outlook_before_dark_follows_rating`, `outlook_names_planets_in_clearest_window`, `outlook_after_dark_uses_current_cloud`, `outlook_splits_planets_by_state`, `outlook_gives_directions_after_dark`, `outlook_is_over_after_dawn`
- [x] 2.2 GREEN: `tonight-outlook.server.ts`
- [x] 2.3 RED: write tests `outlook_text_reads_well`, `outlook_text_after_dark`, `home_html_contains_tonight_summary`
- [x] 2.4 GREEN: 共用元件、`tonight` 文字分類與首頁的開頭
- [x] 2.5 RED: write test `planet_table_shows_window_or_state`
- [x] 2.6 GREEN: 首頁行星表的時段與狀態，以及標題、說明的用詞

## 3. 行星頁與星座頁

Depends on: §2

- [x] 3.1 RED: write tests `planet_cloud_range_covers_its_window`, `planet_list_shows_cloud_and_state`, `planets_page_answers_tonight`, `planets_follow_selected_city`
- [x] 3.2 GREEN: `/planets` 的結論、首段與清單
- [x] 3.3 RED: write tests `night_highlights_are_still_up`, `highlights_fit_the_clearest_window`, `constellation_list_groups_by_visibility`
- [x] 3.4 GREEN: `/constellations` 的結論、首段與推薦的星座
- [x] 3.5 RED: write tests `three_pages_share_one_conclusion`, `pages_make_no_claim_without_weather`
- [x] 3.6 GREEN: 補齊三頁一致與沒有預報時的情形

## 4. 銀河頁與收尾

Depends on: §3

- [x] 4.1 RED: write test `milky_way_answer_assumes_clear_sky`
- [x] 4.2 GREEN: 銀河頁的中英文答案
- [x] 4.3 REFACTOR: 量測首頁運算時間與三頁的下載量；把結論句的字級用途寫進 `DESIGN.md`
