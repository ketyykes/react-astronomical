# Test Plan: add-exoplanets

## exoplanet-explorer

### Requirement: 總覽

| Test name                                 | Scenario             | Assertion                                                              | Why first | Tier |
| ----------------------------------------- | -------------------- | ---------------------------------------------------------------------- | --------- | ---- |
| `exoplanet_data_matches_archive_snapshot` | 第一次造訪           | 總數、日期、最近的一顆；兩份檔案一致；沒有重複代碼；缺值為 null 而非 0 | 資料正確  | unit |
| `exoplanet_page_works_without_javascript` | 第一次造訪、搜尋引擎 | 總數、最近一顆、三份清單與選取的行星都在；Markdown 也有                | AEO       | e2e  |

### Requirement: 全部行星的圖

| Test name                         | Scenario     | Assertion                                                            | Why first        | Tier |
| --------------------------------- | ------------ | -------------------------------------------------------------------- | ---------------- | ---- |
| `chart_positions_follow_log_axes` | 和太陽系比較 | 地球在星光 1、大小 1 的位置；軸的方向與界線；座標與點選互換          | 對數軸容易錯     | unit |
| `planet_can_be_found_and_shared`  | 選取         | 點圖、鍵盤與搜尋都能選到；網址有代碼；直接開啟相同；中文名稱也能搜尋 | 主要流程         | e2e  |
| `chart_failure_keeps_page_usable` | 資料載入失敗 | 說明文字出現，重點行星仍可選                                         | 外部檔案可能失敗 | e2e  |

### Requirement: 站在那裡

| Test name                              | Scenario           | Assertion                                                     | Why first | Tier |
| -------------------------------------- | ------------------ | ------------------------------------------------------------- | --------- | ---- |
| `standing_there_is_computed_from_data` | 比鄰星 b、缺少資料 | 恆星視直徑、一年、星光、旅行時間與已知值相符；缺資料時為 null | 換算正確  | unit |

### Requirement: 重點清單

| Test name                      | Scenario | Assertion                                                                | Why first | Tier |
| ------------------------------ | -------- | ------------------------------------------------------------------------ | --------- | ---- |
| `similar_planets_state_limits` | 最像地球 | 依規則挑選並排序；說明含「不知道有沒有大氣或水」；沒有「適合居住」的斷言 | 避免誤導  | unit |

### Requirement: 說明與來源

| Test name                            | Scenario | Assertion                                           | Why first | Tier |
| ------------------------------------ | -------- | --------------------------------------------------- | --------- | ---- |
| `exoplanet_sources_are_acknowledged` | 來源     | 致謝文字、日期與 https 來源；常見問題第一句直接回答 | 授權要求  | e2e  |

### Requirement: 可被找到

| Test name                              | Scenario | Assertion                                                        | Why first | Tier |
| -------------------------------------- | -------- | ---------------------------------------------------------------- | --------- | ---- |
| `exoplanet_page_is_linked_and_indexed` | 搜尋引擎 | 行星頁與太陽系頁有連結；網站地圖、`llms.txt`、標題、描述與分享圖 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
