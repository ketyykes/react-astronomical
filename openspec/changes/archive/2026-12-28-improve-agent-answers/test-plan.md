# Test Plan: improve-agent-answers

## public-api

### Requirement: 唯讀資料端點

| Test name                            | Scenario                                               | Assertion                                                    | Why first          | Tier |
| ------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------ | ------------------ | ---- |
| `every_documented_endpoint_responds` | 取得今晚天空、取得行星資料、每個端點都可用、允許跨網域 | 既有測試延伸：所有端點仍符合各自的結構，`tonight` 有 `night` | 結構一改全部受影響 | e2e  |

### Requirement: 當地時刻

| Test name                            | Scenario                       | Assertion                                                                                    | Why first      | Tier |
| ------------------------------------ | ------------------------------ | -------------------------------------------------------------------------------------------- | -------------- | ---- |
| `times_use_city_offset`              | 附時差的當地時間、日光節約時間 | 東京 `+09:00`、倫敦夏令 `+01:00`、紐約 `-05:00`；與原時刻相同；所有端點都沒有以 Z 結尾的時刻 | 核心行為       | unit |
| `imprecise_launch_times_stay_in_utc` | 時間未定的發射                 | 紐約查詢只確定到日期的發射 → 日期與來源相同                                                  | 換算會改變日期 | unit |

### Requirement: 來源失效時的指引

| Test name                    | Scenario       | Assertion                              | Why first      | Tier |
| ---------------------------- | -------------- | -------------------------------------- | -------------- | ---- |
| `missing_source_returns_503` | 發射資料拿不到 | 既有測試延伸：`Retry-After` 與查詢網址 | 代理需要下一步 | unit |

### Requirement: 可直接引用的比較結果

| Test name                           | Scenario   | Assertion                 | Why first    | Tier |
| ----------------------------------- | ---------- | ------------------------- | ------------ | ---- |
| `solar_system_names_nearest_planet` | 最近的行星 | 2026-12-28 為金星與海王星 | 常被問的問題 | unit |

## mcp-server

### Requirement: 工具說明與 API 一致

| Test name                               | Scenario | Assertion                                          | Why first   | Tier |
| --------------------------------------- | -------- | -------------------------------------------------- | ----------- | ---- |
| `mcp_missing_source_explains_next_step` | 來源失效 | 錯誤內容含重試時間與查詢網址；說明不再要求換算時區 | 與 API 一致 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
