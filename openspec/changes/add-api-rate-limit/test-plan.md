# Test Plan: add-api-rate-limit

## public-api

### Requirement: 流量限制

| Test name                                  | Scenario                   | Assertion                                                                                                      | Why first                  | Tier |
| ------------------------------------------ | -------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------- | ---- |
| `requests_within_limit_pass`               | 未超過                     | 前 60 次照常；鍵為 IP                                                                                          | 不可影響正常使用           | unit |
| `requests_over_limit_get_429`              | 超過                       | 第 61 次為 429、既有錯誤格式、`Retry-After`、跨網域標頭，資料不會被計算                                        | 核心行為                   | unit |
| `limits_are_separate_per_ip`               | 不同 IP                    | 一個 IP 超過後，另一個照常                                                                                     | 避免互相影響               | unit |
| `api_and_mcp_share_one_limit`              | API 與 MCP 合併計算        | API 用完後 MCP 也是 429                                                                                        | 需求明訂                   | unit |
| `requests_pass_without_limiter`            | 沒有限流服務或服務出錯     | 沒有 binding、沒有 IP、`limit()` 拋錯都放行，記錄內容不含 IP                                                   | 不可讓網站壞掉             | unit |
| `preflight_is_not_counted`                 | 未超過                     | OPTIONS 不呼叫限流                                                                                             | 瀏覽器端代理的額度不應減半 | unit |
| `only_agent_routes_are_limited`            | 不限制的路徑、改變網址寫法 | 只有兩個路由掛上限流；以正式建置在本機 Workers 執行環境另外實測：各種寫法的 API 網址都計入，網頁與文件不受影響 | 防止繞過                   | unit |
| `rate_limit_binding_matches_documentation` | 超過                       | 部署設定的次數與週期和程式中的常數相同                                                                         | 兩個套件各寫一次           | unit |

### Requirement: 說明流量限制

| Test name                    | Scenario | Assertion                                         | Why first        | Tier |
| ---------------------------- | -------- | ------------------------------------------------- | ---------------- | ---- |
| `documents_state_rate_limit` | 查詢文件 | OpenAPI、`llms.txt`、開發者頁中英文都有次數與 429 | 代理需要事先知道 | unit |

## mcp-server

### Requirement: MCP 流量限制

| Test name                        | Scenario                         | Assertion                                                             | Why first      | Tier |
| -------------------------------- | -------------------------------- | --------------------------------------------------------------------- | -------------- | ---- |
| `mcp_batch_counts_every_message` | 批次請求                         | 5 則計 5 次、空批次與非 JSON 計 1 次，MCP 仍讀得到內容                | 避免用批次放大 | unit |
| `mcp_client_reports_rate_limit`  | 用戶端超過上限、連線時就超過上限 | 官方用戶端在兩種協定版本下呼叫工具與連線都拋出錯誤，含 429 與等待時間 | 真實用戶端才準 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
