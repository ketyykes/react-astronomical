# Tasks: add-api-rate-limit

## 1. 流量限制

- [x] 1.1 RED: write tests `requests_within_limit_pass`, `requests_over_limit_get_429`, `limits_are_separate_per_ip`, `api_and_mcp_share_one_limit`, `requests_pass_without_limiter`, `preflight_is_not_counted`, `mcp_client_reports_rate_limit`
- [x] 1.2 GREEN: 限流 middleware 與 Worker 入口
- [x] 1.3 RED: write tests `documents_state_rate_limit`, `rate_limit_binding_matches_documentation`
- [x] 1.4 GREEN: 部署設定的 binding 與說明文件
- [x] 1.5 以正式建置在本機 Workers 執行環境驗證 `only_agent_routes_are_limited`
- [x] 1.6 審查修正：批次依訊息數量計數（`mcp_batch_counts_every_message`）、測試 binding 名稱、如實說明 IP 的保留
- [x] 1.7 部署後在預覽版確認 429（第 62 次觸發，API 與 MCP 合併計算，網頁與文件不受影響，61 秒後恢復）
