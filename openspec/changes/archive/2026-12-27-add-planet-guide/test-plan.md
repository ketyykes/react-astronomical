# Test Plan: add-planet-guide

## planet-guide

### Requirement: 今晚的行星

| Test name                              | Scenario         | Assertion                                                                              | Why first          | Tier |
| -------------------------------------- | ---------------- | -------------------------------------------------------------------------------------- | ------------------ | ---- |
| `planet_nights_match_tonight`          | 與首頁一致       | 多城市、多日期：五顆肉眼行星名單、最佳時刻、仰角與 `getTonight()` 相同                 | 兩頁矛盾最傷可信度 | unit |
| `planet_windows_meet_visibility_rules` | 與首頁一致       | 每段時段內取樣：太陽低於門檻、行星仰角 ≥ 10 度，時段外則不符                           | 時段計算核心       | unit |
| `opposition_night_is_all_night`        | 衝的當晚整夜可見 | 台北、倫敦、雪梨在 2027 年木星、火星、土星衝當晚 → 整夜；倫敦 2031-06-15 木星衝 → 深夜 | 直覺與文案         | unit |
| `hidden_planet_has_reason`             | 整夜看不到       | 離太陽太近、天黑時太低、整夜在地平線下三種原因各一例                                   | 直接回答為什麼     | unit |

### Requirement: 行星頁

| Test name                            | Scenario       | Assertion                                               | Why first    | Tier |
| ------------------------------------ | -------------- | ------------------------------------------------------- | ------------ | ---- |
| `planets_page_answers_tonight`       | 開頭直接回答   | HTML 開頭句含行星名稱與時段，或明說沒有；不依賴執行日期 | AEO 承諾     | e2e  |
| `planets_follow_selected_city`       | 切換城市       | 改選東京 → 標題與時刻改變                               | 城市差異     | e2e  |
| `planet_faq_has_answers_and_sources` | 常見問題附來源 | 每題有答案與來源連結                                    | AEO 與可信度 | e2e  |

### Requirement: 整夜時間軸

| Test name                            | Scenario       | Assertion                                    | Why first      | Tier |
| ------------------------------------ | -------------- | -------------------------------------------- | -------------- | ---- |
| `timeline_bars_match_table`          | 時段與資料一致 | 每條橫線的起訖換算回時刻與表格相同，且在圖內 | 圖文一致       | e2e  |
| `timeline_hour_labels_keep_distance` | 時段與資料一致 | 日光節約時間轉換夜，標示間隔至少 3 小時      | 窄螢幕文字相黏 | unit |
| `timeline_marks_current_time`        | 今晚正在進行   | 夜間有現在標記，白天沒有                     | 即時感         | unit |

### Requirement: 行星大事

| Test name                                  | Scenario           | Assertion                                                               | Why first            | Tier |
| ------------------------------------------ | ------------------ | ----------------------------------------------------------------------- | -------------------- | ---- |
| `planet_events_match_reference`            | 日期與參考資料相符 | 2027 年四次外行星衝誤差 ≤ 1 小時、七次大距誤差 ≤ 1 天                   | 正確性基礎           | unit |
| `conjunction_separations_match_reference`  | 相合的角距         | 5/8 金土 0.61 度、11/25 金火 0.31 度，誤差 ≤ 0.02 度、時刻誤差 ≤ 2 小時 | 自行實作的搜尋       | unit |
| `conjunction_near_sun_is_not_visible`      | 看不到的相合       | 8/26 金木 → 任何城市都看不到，原因為離太陽太近                          | 安全與誠實           | unit |
| `hidden_planet_events_are_collapsed`       | 看不到的相合       | 看不到的收在 `<details>`，兩組各自依日期排序                            | 清單可讀性           | unit |
| `opposition_best_time_marks_next_day`      | 日期與參考資料相符 | 最佳時刻已過午夜時標示隔天                                              | 避免早一天出門       | unit |
| `collapsed_planet_events_stay_in_markdown` | 看不到的相合       | Markdown 版仍含收合內容                                                 | 內容完整             | e2e  |
| `planet_events_cover_coming_years`         | 日期與參考資料相符 | 靜態資料涵蓋今天起至少 3 年                                             | 避免資料過期無人發現 | unit |

## event-calendar

### Requirement: 合併天象時間表

| Test name                              | Scenario             | Assertion                                                                     | Why first    | Tier |
| -------------------------------------- | -------------------- | ----------------------------------------------------------------------------- | ------------ | ---- |
| `events_include_visible_planet_events` | 納入看得到的行星事件 | 台北 2027 年含木星衝、土星衝、5/8 金土合，不含 8/26 金木合，路徑為 `/planets` | 首頁與行事曆 | unit |

## public-api

### Requirement: 唯讀資料端點

| Test name                              | Scenario     | Assertion                                    | Why first | Tier |
| -------------------------------------- | ------------ | -------------------------------------------- | --------- | ---- |
| `planets_endpoint_returns_all_planets` | 取得行星資料 | 七顆行星與一年大事，數值與頁面使用的函式相同 | 出口一致  | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test（未變更的情境沿用主規格既有測試）
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
