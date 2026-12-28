# Test Plan: add-constellation-guide

## constellation-guide

### Requirement: 星座資料

| Test name                        | Scenario           | Assertion                                         | Why first      | Tier |
| -------------------------------- | ------------------ | ------------------------------------------------- | -------------- | ---- |
| `constellation_data_is_complete` | 資料完整、已知數值 | 88 個、欄位齊全、面積總和與長蛇座、南十字座的數值 | 其他功能的基礎 | unit |

### Requirement: 可見時間

| Test name                                | Scenario                     | Assertion                                                                                           | Why first  | Tier |
| ---------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------- | ---------- | ---- |
| `best_months_match_known_constellations` | 獵戶座在台北                 | 獵戶座 1–2 月、天蠍座 7–8 月、仰角與方向正確；雪梨的方向在北方                                      | 核心答案   | unit |
| `hidden_constellations_are_reported`     | 看不到的星座、只看得到一部分 | 倫敦的南十字座看不到並有臨界緯度；台北最高只有約 5 度，同樣標示看不到；台北的船底座為只看得到一部分 | 避免誤導   | unit |
| `tonight_position_is_during_darkness`    | 今晚的位置                   | 時刻都在天黑期間、高於 10 度；今晚看不到時為 null                                                   | 與首頁一致 | unit |

### Requirement: 星座列表頁

| Test name                                 | Scenario   | Assertion                                 | Why first | Tier |
| ----------------------------------------- | ---------- | ----------------------------------------- | --------- | ---- |
| `constellation_list_groups_by_visibility` | 今晚看得到 | HTML 列出 88 個連結，第一組為今晚看得到的 | 列表完整  | e2e  |
| `constellation_filter_matches_names`      | 依名稱篩選 | 中文、英文、拉丁文都能篩選；無結果有提示  | 主要互動  | e2e  |

### Requirement: 星座頁

| Test name                                   | Scenario           | Assertion                                                           | Why first    | Tier |
| ------------------------------------------- | ------------------ | ------------------------------------------------------------------- | ------------ | ---- |
| `constellation_page_answers_when_and_where` | 直接回答、亮星清單 | `/constellations/ori` 的 HTML 句子與亮星                            | 供引用       | e2e  |
| `constellation_chart_fits_whole_shape`      | 放大的星圖         | 88 個星座的連線都在畫面內；仙王座、小熊座、雙魚座的線段沒有橫跨畫面 | 投影最容易錯 | unit |
| `unknown_constellation_returns_404`         | 不存在的星座       | 404 與列表連結                                                      | 避免空白頁   | e2e  |

### Requirement: 搜尋與分享

| Test name                      | Scenario     | Assertion                                | Why first | Tier |
| ------------------------------ | ------------ | ---------------------------------------- | --------- | ---- |
| `sitemap_lists_constellations` | 列入 sitemap | 含 89 個路徑的兩種語系；標題與描述不重複 | 收錄      | unit |

### Requirement: 星座資料介面

| Test name                             | Scenario | Assertion                          | Why first    | Tier |
| ------------------------------------- | -------- | ---------------------------------- | ------------ | ---- |
| `constellation_resource_matches_page` | 代理查詢 | 單一星座與頁面一致；未知 id 為 400 | 人與代理一致 | e2e  |

## tonight-sky

### Requirement: 星圖連到星座頁

| Test name                                 | Scenario     | Assertion                          | Why first        | Tier |
| ----------------------------------------- | ------------ | ---------------------------------- | ---------------- | ---- |
| `sky_chart_labels_link_to_constellations` | 點選星座名稱 | 滑鼠與鍵盤都能前往，保留城市與語系 | 首頁到內頁的路徑 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
