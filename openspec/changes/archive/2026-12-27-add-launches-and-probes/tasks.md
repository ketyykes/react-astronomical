# Tasks: add-launches-and-probes

## 1. 發射資料

- [x] 1.1 RED: write tests `launches_are_fetched_once_within_ttl`, `stale_launches_are_used_when_source_fails`, `launches_are_null_without_any_data`, `invalid_launch_records_are_skipped`
- [x] 1.2 GREEN: 新增 `launches.server.ts` 的擷取、驗證與快取
- [x] 1.3 RED: write tests `next_launch_skips_completed_launches`, `launch_time_precision_is_classified`
- [x] 1.4 GREEN: 新增下一次發射與時間精度的判定

## 2. 深空探測器頁

- [x] 2.1 RED: write tests `probe_distance_matches_horizons`, `earth_distance_varies_through_year`
- [x] 2.2 GREEN: 新增探測器資料與位置計算
- [x] 2.3 RED: write tests `probe_page_answers_farthest_object`, `probe_distance_ticks_without_announcements`, `probe_map_has_text_equivalent`, `message_round_trip_is_twice_one_way`, `probe_faq_has_answers_and_sources`
- [x] 2.4 GREEN: 新增 `/probes` 頁面，登錄導覽與公開頁面

## 3. 發射時程頁

Depends on: §1, §2

- [x] 3.1 RED: write tests `launch_page_answers_next_launch`, `launch_list_items_are_complete`, `launch_page_credits_source`, `launch_page_explains_missing_data`
- [x] 3.2 GREEN: 新增 `/launches` 頁面與端對端測試用的假來源，登錄導覽與公開頁面
- [x] 3.3 RED: write tests `countdown_updates_every_second`, `imprecise_launch_shows_no_countdown`, `countdown_requires_exact_time`, `launch_faq_has_answers_and_sources`
- [x] 3.4 GREEN: 新增倒數元件與時間精度顯示
