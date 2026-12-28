# Test Plan: use-workers-cache

## page-cache

### Requirement: 快取公開頁面

| Test name                           | Scenario                     | Assertion                                                                                 | Why first    | Tier |
| ----------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------- | ------------ | ---- |
| `edge_cache_uses_remaining_time`    | 短時間內重複請求、稍舊的內容 | 剛產生、存放 40 秒與 5 分鐘時，告訴 Cloudflare 的時間合計不超過 10 分鐘；瀏覽器的標頭不變 | 避免兩層相加 | unit |
| `timeless_pages_are_kept_for_a_day` | 與時間無關的頁面、不同的版本 | 黑洞頁 5 小時後沒有重新渲染；新部署會重新渲染                                             | 減少渲染     | unit |

### Requirement: 即時數值不受快取影響

| Test name                                  | Scenario                     | Assertion                                                               | Why first | Tier |
| ------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------- | --------- | ---- |
| `elapsed_time_includes_age_of_cached_page` | 來自快取的頁面、裝置時鐘不準 | 存放 9 分鐘且時鐘正確時差 9 分鐘；時鐘快或慢 3 小時時誤差不超過存放時間 | 正確性    | unit |

### Requirement: 不快取的內容

| Test name                                   | Scenario                                         | Assertion                                                                                    | Why first      | Tier |
| ------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------- | ---- |
| `uncacheable_responses_are_marked_no_store` | 含生日的網址、API 與 MCP、沒有標示快取時間的回應 | 登入、API、生日、錯誤、轉址、`Set-Cookie` 與沒有標頭的回應都標示不儲存；行事曆保留原本的時間 | 隱私與流量限制 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
