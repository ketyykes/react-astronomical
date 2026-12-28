# Test Plan: add-asteroid-approaches

## asteroid-approaches

### Requirement: 接下來的掠過

| Test name                                | Scenario           | Assertion                                                          | Why first | Tier |
| ---------------------------------------- | ------------------ | ------------------------------------------------------------------ | --------- | ---- |
| `approaches_are_parsed_with_uncertainty` | 不確定             | 時刻、距離與倍數換算；時刻誤差大時只給日期、距離給範圍；過去的不列 | 正確性    | unit |
| `asteroid_page_answers_directly`         | 直接回答、距離的圖 | 關閉 JavaScript 時第一段有日期、距離、大小與不會撞上；圖與清單一致 | 主要內容  | e2e  |

### Requirement: 大小的說法

| Test name                | Scenario | Assertion                           | Why first  | Tier |
| ------------------------ | -------- | ----------------------------------- | ---------- | ---- |
| `size_is_shown_as_range` | 估計範圍 | 絕對星等換算的範圍與 JPL 對照表相符 | 避免假精確 | unit |

### Requirement: 阿波菲斯

| Test name                       | Scenario     | Assertion                      | Why first    | Tier |
| ------------------------------- | ------------ | ------------------------------ | ------------ | ---- |
| `apophis_section_cites_sources` | 會不會撞地球 | 日期、距離、不會撞上與來源連結 | 事實需可查證 | e2e  |

### Requirement: 遵守來源的使用條款

| Test name                               | Scenario | Assertion                                                                   | Why first          | Tier |
| --------------------------------------- | -------- | --------------------------------------------------------------------------- | ------------------ | ---- |
| `source_is_requested_once`              | 重複請求 | 12 小時內只請求一次，同時的請求也只有一個在進行；標頭有名稱、版本與聯絡網址 | 遵守條款           | unit |
| `asteroid_page_survives_source_failure` | 來源失效 | 200、有說明，其他內容照常；API 回 503                                       | 外部來源一定會失效 | e2e  |

### Requirement: 可被找到

| Test name                        | Scenario | Assertion                                           | Why first | Tier |
| -------------------------------- | -------- | --------------------------------------------------- | --------- | ---- |
| `asteroid_resource_matches_page` | 代理查詢 | API 與頁面一致；MCP 工具存在；網站地圖與 `llms.txt` | 代理使用  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
