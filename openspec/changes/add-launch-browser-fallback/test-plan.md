# Test Plan: add-launch-browser-fallback

## launch-schedule

### Requirement: 瀏覽器補抓發射資料

| Test name                                              | Scenario                     | Assertion                                                                                     | Why first                | Tier |
| ------------------------------------------------------ | ---------------------------- | --------------------------------------------------------------------------------------------- | ------------------------ | ---- |
| `browser_loads_launches_when_server_cannot`            | 伺服器沒有資料時由瀏覽器補上 | 攔截來源請求並回傳資料 → 先有取得中提示，之後出現下一次發射、清單與更新時間；請求不帶自訂標頭 | 線上目前的狀況           | e2e  |
| `browser_loaded_countdown_ignores_device_clock`        | 裝置時鐘不準                 | 裝置時鐘快 4 天 → 倒數與下一次發射和伺服器版相同                                              | 既有倒數的保證不能退步   | e2e  |
| `browser_reuses_pending_launch_request`                | 伺服器沒有資料時由瀏覽器補上 | 站內換頁進入時 effect 執行兩次，只請求來源一次                                                | 訪客每小時只有 15 次額度 | e2e  |
| `missing_launches_stay_explained_when_browser_fails`   | 瀏覽器也拿不到               | 來源回 429 → 說明與連結仍在，提示消失                                                         | 失敗時不能卡在取得中     | e2e  |
| `browser_does_not_request_source_when_server_has_data` | 伺服器有資料                 | 開啟頁面並等 hydration → 沒有對來源的請求                                                     | 避免浪費訪客額度         | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
