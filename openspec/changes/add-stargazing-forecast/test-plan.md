# Test Plan: add-stargazing-forecast

## stargazing-forecast

### Requirement: 天氣預報取得與快取

| Test name                                   | Scenario           | Assertion                                                             | Why first          | Tier |
| ------------------------------------------- | ------------------ | --------------------------------------------------------------------- | ------------------ | ---- |
| `forecast_is_cached_per_city`               | 快取期間不重複請求 | 同城市期限內只請求一次，不同城市各一次；期限取 Expires 且至少 30 分鐘 | 遵守來源條款       | unit |
| `stale_forecast_expires`                    | 沒有天氣資料       | 失敗時沿用舊資料；舊資料不再涵蓋今晚時視為沒有                        | 避免用過時的雲量   | unit |
| `stargazing_page_explains_missing_forecast` | 沒有天氣資料       | 來源失效的伺服器：200、有說明、有天黑時段與月亮                       | 外部來源一定會失效 | e2e  |

### Requirement: 觀星判斷

| Test name                                | Scenario                       | Assertion                                             | Why first        | Tier |
| ---------------------------------------- | ------------------------------ | ----------------------------------------------------- | ---------------- | ---- |
| `night_rating_follows_cloud_rules`       | 雲少的夜晚、整晚多雲、介於中間 | 各種雲量序列 → 等級與時段；邊界 30%、70%、剛好 2 小時 | 核心規則         | unit |
| `night_rating_mentions_moonlight`        | 月光明亮                       | 建議時段內月亮在上且 > 50% → 標示月光                 | 滿月晴夜常被誤會 | unit |
| `night_without_darkness_uses_lowest_sun` | 整晚不會天黑                   | 倫敦夏至 → 以太陽最低的時段判斷並標示                 | 高緯度           | unit |

### Requirement: 觀星預報頁

| Test name                          | Scenario           | Assertion                                                   | Why first        | Tier |
| ---------------------------------- | ------------------ | ----------------------------------------------------------- | ---------------- | ---- |
| `stargazing_html_answers_directly` | 直接回答、資料來源 | HTML 開頭句有城市、判斷、時段、雲量；有來源、授權與更新時間 | 供引用           | e2e  |
| `stargazing_hours_are_readable`    | 逐時資料           | 每晚有逐時表格或清單，含時刻、雲量、天色、月亮              | 圖以外的等效內容 | e2e  |

### Requirement: 首頁雲量

| Test name                   | Scenario | Assertion                                        | Why first      | Tier |
| --------------------------- | -------- | ------------------------------------------------ | -------------- | ---- |
| `home_shows_cloud_forecast` | 首頁顯示 | 有判斷句與連結；來源失效時沒有該句且其他內容正常 | 首頁不能受影響 | e2e  |

### Requirement: 觀星預報資料

| Test name                          | Scenario | Assertion                                          | Why first    | Tier |
| ---------------------------------- | -------- | -------------------------------------------------- | ------------ | ---- |
| `stargazing_resource_matches_page` | 代理查詢 | API 的等級、時段、雲量與 HTML 一致；來源失效回 503 | 人與代理一致 | e2e  |

### Requirement: 觀星常見問題

| Test name                                | Scenario       | Assertion            | Why first      | Tier |
| ---------------------------------------- | -------------- | -------------------- | -------------- | ---- |
| `stargazing_faq_has_answers_and_sources` | 常見問題附來源 | 每題有答案段落與連結 | 供答案引擎引用 | e2e  |

## iss-passes

### Requirement: 過境時的雲量

| Test name                        | Scenario             | Assertion                                                        | Why first    | Tier |
| -------------------------------- | -------------------- | ---------------------------------------------------------------- | ------------ | ---- |
| `pass_list_shows_cloud_forecast` | 有預報、超出預報範圍 | 範圍內的列有百分比，之後的列標示尚無預報；來源失效時過境資料照常 | 最實用的整合 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
