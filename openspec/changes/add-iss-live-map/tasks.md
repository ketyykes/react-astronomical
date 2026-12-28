# Tasks: add-iss-live-map

## 1. 位置、軌跡與地區

- [x] 1.1 RED: write tests `iss_position_matches_reference`, `interpolated_position_stays_close`, `track_splits_at_date_line`, `distance_is_a_straight_line_through_earth`, `night_area_matches_sun_altitude`
- [x] 1.2 GREEN: 新增軌跡取樣、內插、分段與晝夜分界計算
- [x] 1.3 RED: write test `region_lookup_names_known_places`
- [x] 1.4 GREEN: 新增地區網格、陸地外框資料與產生腳本

## 2. 即時地圖

Depends on: §1

- [x] 2.1 RED: write tests `iss_page_says_where_it_is`, `live_map_is_hidden_without_orbit`, `map_has_legend_and_text`, `night_side_is_clearly_darker`, `iss_endpoint_returns_current_position`
- [x] 2.2 GREEN: `/iss` 新增地圖與文字說明，公開 API 的太空站資料加入目前位置
- [x] 2.3 RED: write tests `iss_marker_moves_silently`, `track_is_reloaded_before_it_ends`, `live_region_follows_station`, `failed_reload_keeps_page_and_retries`, `back_navigation_shows_current_position`, `position_text_matches_between_server_and_browser`, `pages_are_not_stored_but_resources_keep_caching`
- [x] 2.4 GREEN: 每秒更新與自動重新取得軌跡
