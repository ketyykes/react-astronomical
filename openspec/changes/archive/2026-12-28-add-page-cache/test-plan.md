# Test Plan: add-page-cache

## page-cache

### Requirement: 快取公開頁面

| Test name                                | Scenario         | Assertion                                                                | Why first      | Tier |
| ---------------------------------------- | ---------------- | ------------------------------------------------------------------------ | -------------- | ---- |
| `fresh_page_is_served_without_rendering` | 短時間內重複請求 | 第二次沒有渲染，內容、狀態與標頭相同，另有 `Age`                         | 主要目的       | unit |
| `stale_page_is_served_and_refreshed`     | 稍舊的內容       | 5 分鐘時立即回應舊內容並在背景更新；更新失敗不影響；超過 10 分鐘重新產生 | 使用者感受     | unit |
| `versions_are_cached_separately`         | 不同的版本       | HTML 與 Markdown、不同查詢字串、不同建置編號互不相干                     | 內容錯誤最嚴重 | unit |

### Requirement: 即時數值不受快取影響

| Test name                                         | Scenario                     | Assertion                                                   | Why first          | Tier |
| ------------------------------------------------- | ---------------------------- | ----------------------------------------------------------- | ------------------ | ---- |
| `elapsed_time_includes_age_of_cached_page`        | 來自快取的頁面、裝置時鐘不準 | 9 分鐘前的頁面、時鐘快慢 3 小時，經過時間都正確；換頁後也是 | 位置會差數千公里   | unit |
| `elapsed_time_starts_at_zero_without_server_time` | 來自快取的頁面               | 沒有伺服器時刻時從載入起算                                  | 開發環境與舊瀏覽器 | unit |
| `elapsed_time_is_never_negative`                  | 來自快取的頁面               | 剛產生的頁面為 0                                            | 倒數不可倒退       | unit |
| `time_sensitive_pages_are_not_served_stale`       | 來自快取的頁面               | 太空站與發射頁超過 1 分鐘就重新產生                         | 「進行中」會過期   | unit |

### Requirement: 不快取的內容

| Test name                                     | Scenario                 | Assertion                                                                                    | Why first      | Tier |
| --------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------- | -------------- | ---- |
| `private_and_dynamic_requests_are_not_cached` | 含生日的網址、API 與 MCP | 生日、登入、dashboard、API、MCP、POST、404、302、`Set-Cookie` 都不讀也不寫；含英文與 `.data` | 隱私與流量限制 | unit |

### Requirement: 快取失效時照常運作

| Test name                       | Scenario     | Assertion                            | Why first    | Tier |
| ------------------------------- | ------------ | ------------------------------------ | ------------ | ---- |
| `page_renders_when_cache_fails` | 沒有快取服務 | 沒有快取、讀取與寫入拋錯時都正常回應 | 不可造成故障 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
