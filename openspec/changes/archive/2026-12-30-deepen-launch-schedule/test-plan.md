# Test Plan: deepen-launch-schedule

## launch-schedule

| Test name                               | Scenario                 | Assertion                      | Why first        | Tier |
| --------------------------------------- | ------------------------ | ------------------------------ | ---------------- | ---- |
| `one_request_covers_recent_launches`    | 快取期間不重複請求       | 網址一天只變一次，只請求一次   | 額度很少         | unit |
| `recent_results_are_separated`          | 剛發射完、發射失敗       | 不列入後續，三天前的不列       | 兩個清單不能重複 | unit |
| `taiwan_satellite_follows_the_schedule` | 清單裡有、沒有、目標已過 | 三種說法                       | 時間常改         | unit |
| `countdown_follows_the_answer`          | 下一次發射               | 倒數在任務說明之前，有直播連結 | 第一個畫面       | e2e  |
| `recent_results_are_listed`             | 剛發射完                 | 時刻、任務、火箭與成功         | 常被查           | e2e  |
| `launch_list_items_are_complete`        | 編號未定的任務           | 沒有「TBD?」                   | 沿用既有測試     | e2e  |
| `unnumbered_missions_are_cleaned`       | 編號未定的任務           | 名稱與編號分開                 | 開頭和清單共用   | unit |
| `launch_api_has_recent_results`         | 查詢最近的結果           | 和頁面相同                     | 對外的契約       | unit |
