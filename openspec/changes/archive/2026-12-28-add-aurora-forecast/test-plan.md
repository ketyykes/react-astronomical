# Test Plan: add-aurora-forecast

## aurora-forecast

### Requirement: 目前與三天預報

| Test name                                   | Scenario                 | Assertion                                                                        | Why first    | Tier |
| ------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------- | ------------ | ---- |
| `kp_forecast_is_parsed_with_time_and_scale` | 平靜、磁暴、已發生與預報 | 真實格式：UTC 時刻、觀測與預報分開、目前時段取對、G 等級；跨越時段邊界與資料缺口 | 時區最容易錯 | unit |
| `kp_chart_separates_observed_and_forecast`  | 平靜、已發生與預報       | 第一段含目前與最高 Kp；圖有文字替代；標明時區；沒有 JavaScript 也看得到          | 主要內容     | e2e  |

### Requirement: 極光機率地圖

| Test name                        | Scenario               | Assertion                                                                             | Why first        | Tier |
| -------------------------------- | ---------------------- | ------------------------------------------------------------------------------------- | ---------------- | ---- |
| `aurora_map_matches_model_cells` | 查看北半球             | 合併後的路徑還原成格子時與原始級距相同；跨越經度 0 度不斷開；兩極都對；輸出大小有上限 | 投影與合併容易錯 | unit |
| `aurora_map_switches_hemisphere` | 查看北半球、切換南半球 | 兩個半球的地圖、地點與資料時間；網址可分享、返回可用                                  | 主要互動         | e2e  |

### Requirement: 地點與夜晚

| Test name                               | Scenario             | Assertion                                                                                                        | Why first  | Tier |
| --------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------- | ---- |
| `nights_handle_polar_day_and_night`     | 選擇地點、永晝、極夜 | 特羅姆瑟 12 月、6 月，以及雷克雅維克 3 月、荷巴特：時段與太陽高度相符；永晝沒有時段；極夜整天；Kp 取時段內最大值 | 高緯度邊界 | unit |
| `place_shows_next_nights_in_local_time` | 選擇地點             | 選擇後顯示當地時間與時區，網址有 place；無效的 place 使用預設                                                    | 主要流程   | e2e  |

### Requirement: 27 天展望

| Test name                     | Scenario | Assertion                            | Why first | Tier |
| ----------------------------- | -------- | ------------------------------------ | --------- | ---- |
| `outlook_is_parsed_from_text` | 安排行程 | 27 筆日期與 Kp；跨年；格式錯誤時拋錯 | 文字格式  | unit |

### Requirement: 資料取不到

| Test name                           | Scenario           | Assertion                                                         | Why first    | Tier |
| ----------------------------------- | ------------------ | ----------------------------------------------------------------- | ------------ | ---- |
| `aurora_sources_fail_independently` | 部分失敗、全部失敗 | 各來源失敗、格式不符、過舊時只有該項為 null，沿用尚未過期的舊資料 | 外部來源常見 | unit |
| `aurora_page_works_without_sources` | 部分失敗、全部失敗 | 頁面 200、有說明與官方連結、常見問題照常、主控台沒有錯誤          | 頁面不可壞   | e2e  |

### Requirement: 說明與來源

| Test name                  | Scenario       | Assertion                                                          | Why first    | Tier |
| -------------------------- | -------------- | ------------------------------------------------------------------ | ------------ | ---- |
| `aurora_faq_answers_first` | 台灣看不看得到 | 每題第一句直接回答，來源為 https；頁面標明整理自 NOAA 且非官方預報 | 條款與可信度 | e2e  |

### Requirement: 可被找到與查詢

| Test name                           | Scenario   | Assertion                                                    | Why first | Tier |
| ----------------------------------- | ---------- | ------------------------------------------------------------ | --------- | ---- |
| `aurora_resource_reports_forecast`  | 代理查詢   | API 與 MCP 的欄位、當地時間、來源；取不到時為 503 或明確說明 | 代理使用  | unit |
| `aurora_is_in_navigation_and_index` | 從導覽進入 | 各寬度導覽不溢出；網站地圖、`llms.txt`、標題、描述與分享圖   | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
