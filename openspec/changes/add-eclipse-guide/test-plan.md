# Test Plan: add-eclipse-guide

## eclipse-catalog

### Requirement: 日月食資料

| Test name                                       | Scenario                   | Assertion                                              | Why first                  | Tier |
| ----------------------------------------------- | -------------------------- | ------------------------------------------------------ | -------------------------- | ---- |
| `catalog_matches_known_total_solar_eclipse`     | 與已知日食相符             | 2027-08-02 → total、食甚 10:07Z ±2 分、全食 370–395 秒 | 資料正確性是全部內容的基礎 | unit |
| `catalog_matches_known_total_lunar_eclipse`     | 與已知月食相符             | 2028-12-31 → total、食甚 16:52Z ±2 分                  | 同上                       | unit |
| `solar_visibility_ignores_phases_below_horizon` | 太陽在地平線下的階段不計入 | 新加坡 2027-08-02 → 遮蔽比例 < 0.4                     | 最容易誤報的情況           | unit |
| `committed_data_matches_builder`                | 資料檔與計算結果一致       | 重新計算 2027 年 → 與 JSON 相同                        | 防止資料與程式分歧         | unit |

### Requirement: 下一次看得到的日食與月食

| Test name                                   | Scenario         | Assertion                                       | Why first      | Tier |
| ------------------------------------------- | ---------------- | ----------------------------------------------- | -------------- | ---- |
| `next_visible_solar_eclipse_from_taipei`    | 台北的下一次日食 | 自 2026-12-28 → 2030-06-01 partial、遮蔽約 0.24 | 頁面的主要答案 | unit |
| `next_visible_solar_eclipse_from_london`    | 切換城市改變答案 | 自 2026-12-28 → 2027-08-02                      | 城市差異       | unit |
| `eclipse_list_answers_next_visible_eclipse` | 台北的下一次日食 | `/eclipses` 的 HTML 含答案句與遮蔽比例          | AEO 承諾       | e2e  |

### Requirement: 日月食列表

| Test name                               | Scenario               | Assertion                                  | Why first | Tier |
| --------------------------------------- | ---------------------- | ------------------------------------------ | --------- | ---- |
| `eclipse_list_shows_visibility_as_text` | 列出看得到與看不到的食 | 每列有日期、類型與可見文字，連結指向專頁   | 主要路徑  | e2e  |
| `visible_only_filter_is_shareable`      | 只看所選城市看得到的   | 啟用後列數減少、網址帶參數，重新載入仍維持 | 篩選狀態  | e2e  |

### Requirement: 常見問題

| Test name                       | Scenario         | Assertion                          | Why first | Tier |
| ------------------------------- | ---------------- | ---------------------------------- | --------- | ---- |
| `eclipse_faq_is_in_server_html` | 問答可被直接擷取 | 直接請求 HTML 含三個問題標題與答案 | AEO 承諾  | e2e  |

## eclipse-detail

### Requirement: 專頁網址

| Test name                          | Scenario         | Assertion                                       | Why first    | Tier |
| ---------------------------------- | ---------------- | ----------------------------------------------- | ------------ | ---- |
| `eclipse_page_opens_by_slug`       | 開啟存在的專頁   | 200、h1 含日期與類型、JSON-LD 為 BreadcrumbList | 主要路徑     | e2e  |
| `unknown_eclipse_slug_returns_404` | 不存在的代稱     | 404                                             | 防止軟性 404 | e2e  |
| `sitemap_includes_eclipse_pages`   | Sitemap 包含專頁 | 含中英文專頁網址                                | 搜尋探索     | unit |

### Requirement: 所選城市的可見情形

| Test name                                         | Scenario     | Assertion                                | Why first | Tier |
| ------------------------------------------------- | ------------ | ---------------------------------------- | --------- | ---- |
| `eclipse_page_shows_local_times_for_visible_city` | 看得到的城市 | 倫敦 2027-08-02 → 遮蔽比例與三個階段時刻 | 主要路徑  | e2e  |
| `eclipse_page_explains_when_not_visible`          | 看不到的城市 | 台北 → 明確說看不到，並列出倫敦          | 常見情況  | e2e  |
| `lunar_eclipse_lists_all_contacts`                | 月食的階段   | 台北 2028-12-31 → 五個階段依序出現       | 階段對應  | e2e  |

### Requirement: 觀測安全提醒

| Test name                                   | Scenario       | Assertion          | Why first    | Tier |
| ------------------------------------------- | -------------- | ------------------ | ------------ | ---- |
| `solar_eclipse_page_warns_about_eye_safety` | 日食安全提醒   | 含 ISO 12312-2     | 人身安全     | e2e  |
| `lunar_eclipse_page_says_naked_eye_is_safe` | 月食不需要護眼 | 含可直接用肉眼觀看 | 避免錯誤警告 | e2e  |

### Requirement: 食相模擬

| Test name                                       | Scenario           | Assertion                                                              | Why first      | Tier |
| ----------------------------------------------- | ------------------ | ---------------------------------------------------------------------- | -------------- | ---- |
| `simulation_frames_follow_city_view`            | 拖曳改變時刻與畫面 | 倫敦影格頭尾遮蔽為 0、中間最大值與目錄相符；圓心距離在頭尾約等於半徑和 | 幾何正確性     | unit |
| `simulation_falls_back_to_greatest_eclipse`     | 拖曳改變時刻與畫面 | 台北 2027-08-02 → 視角為食甚地點，最大遮蔽為 1                         | 看不到時的替代 | unit |
| `slider_updates_time_and_coverage`              | 拖曳改變時刻與畫面 | 鍵盤移動滑桿 → 時刻、比例、`aria-valuetext` 改變                       | 主要互動       | e2e  |
| `play_button_advances_and_stops`                | 播放與暫停         | 按播放 → 按鈕名稱變暫停、數值增加；到結尾恢復播放                      | 狀態轉換       | e2e  |
| `simulation_starts_at_maximum_without_autoplay` | 不自動播放         | 載入 1 秒後滑桿值不變，且為食甚                                        | 減少動態干擾   | e2e  |
| `corona_appears_only_during_totality`           | 全食時呈現日冕     | 食甚時有日冕元素，起點時沒有                                           | 視覺正確性     | e2e  |

## site-shell

### Requirement: 主導覽

| Test name                          | Scenario     | Assertion                                                             | Why first  | Tier |
| ---------------------------------- | ------------ | --------------------------------------------------------------------- | ---------- | ---- |
| `navigation_marks_current_section` | 標示目前單元 | `/eclipses` 與專頁 → 「日月食」有 `aria-current="page"`，首頁項目沒有 | 主要路徑   | e2e  |
| `navigation_fits_small_screen`     | 小螢幕導覽   | 360px → 連結可見可點、無水平捲動                                      | 手機可用性 | e2e  |
| `navigation_keeps_city`            | 保留觀測城市 | `/?city=tokyo` 點日月食 → `/eclipses?city=tokyo`                      | 狀態保存   | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
