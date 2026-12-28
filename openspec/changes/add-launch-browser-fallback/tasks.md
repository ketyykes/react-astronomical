# Tasks: add-launch-browser-fallback

## 1. 瀏覽器補抓

- [ ] 1.1 RED: write tests `browser_loads_launches_when_server_cannot`, `missing_launches_stay_explained_when_browser_fails`, `browser_does_not_request_source_when_server_has_data`
- [ ] 1.2 GREEN: 抽出共用的解析與排程函式，`/launches` 在伺服器沒有資料時由瀏覽器補抓
