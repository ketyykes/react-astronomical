# Tasks: use-workers-cache

## 1. Workers Cache

- [x] 1.1 RED: write tests `edge_cache_uses_remaining_time`, `timeless_pages_are_kept_for_a_day`, `uncacheable_responses_are_marked_no_store`, `elapsed_time_includes_age_of_cached_page`
- [x] 1.2 GREEN: 快取標頭、與時間無關的頁面、即時數值的時刻
- [x] 1.3 在 `alchemy.run.ts` 開啟 Workers Cache，部署後實測命中與失敗率
