# Tasks: add-page-cache

## 1. 頁面快取

- [x] 1.1 RED: write tests `fresh_page_is_served_without_rendering`, `stale_page_is_served_and_refreshed`, `versions_are_cached_separately`, `private_and_dynamic_requests_are_not_cached`, `page_renders_when_cache_fails`
- [x] 1.2 GREEN: 快取與 Worker 入口
- [x] 1.3 以正式建置在本機 Workers 執行環境驗證，部署後比較線上失敗率
- [x] 1.4 審查修正：補上經過的時間、回應送出後才更新、過境與發射頁不用過期內容、還原全部標頭，並補測試
