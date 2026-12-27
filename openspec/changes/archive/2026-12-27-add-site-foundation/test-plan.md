# Test Plan: add-site-foundation

單元測試放在受測檔案旁的 `*.test.ts`，由 `vite-plus/test` 執行；端對端測試放在 `apps/web/e2e/*.e2e.ts`。

## observing-city

### Requirement: 觀測城市清單

| Test name                                              | Scenario         | Assertion                                                                                   | Why first              | Tier |
| ------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------- | ---------------------- | ---- |
| `every_city_has_valid_coordinates_time_zone_and_names` | 每個城市資料完整 | 代碼唯一；緯度 ±90、經度 ±180；`Intl.DateTimeFormat` 接受時區；`resources` 兩種語系都有名稱 | 其他計算都依賴城市資料 | unit |

### Requirement: 由網址決定觀測城市

| Test name                            | Scenario         | Assertion                                          | Why first        | Tier |
| ------------------------------------ | ---------------- | -------------------------------------------------- | ---------------- | ---- |
| `resolve_city_returns_matching_city` | 指定城市         | `"tokyo"` → 時區 `Asia/Tokyo`                      | 主要路徑         | unit |
| `resolve_city_falls_back_to_taipei`  | 缺少或無效的城市 | `null`、`""`、`"atlantis"`、`"constructor"` → 台北 | 使用者輸入的邊界 | unit |

### Requirement: 選擇觀測城市

| Test name                                | Scenario           | Assertion                                               | Why first    | Tier |
| ---------------------------------------- | ------------------ | ------------------------------------------------------- | ------------ | ---- |
| `selecting_city_updates_url_and_content` | 選擇其他城市       | 選東京 → 網址有 `city=tokyo`，標題含「東京」            | 主要互動     | e2e  |
| `city_form_works_without_javascript`     | 選擇其他城市       | 停用 JavaScript，選東京並送出 → 標題含「東京」          | 漸進增強保證 | e2e  |
| `language_switch_keeps_city`             | 切換語言時保留城市 | `/?city=tokyo` 切英文 → `/en?city=tokyo` 且標題含 Tokyo | 防止狀態遺失 | e2e  |

## tonight-sky

### Requirement: 觀測夜的界定

| Test name                                  | Scenario | Assertion                                                                     | Why first            | Tier |
| ------------------------------------------ | -------- | ----------------------------------------------------------------------------- | -------------------- | ---- |
| `evening_visit_uses_current_night`         | 傍晚造訪 | 12/28 20:00 台北 → 日落在 12/28、日出在 12/29                                 | 其他時刻都依賴此界定 | unit |
| `after_midnight_visit_stays_in_same_night` | 凌晨造訪 | 12/29 02:00 台北 → 結果與前一列相同                                           | 最容易出錯的邊界     | unit |
| `morning_visit_uses_upcoming_night`        | 早晨造訪 | 12/29 09:00 台北 → 日落在 12/29、日出在 12/30，`getSkyChart` 時刻介於兩者之間 | 星圖與時刻表必須一致 | unit |

### Requirement: 日月時刻與月相

| Test name                                    | Scenario               | Assertion                                        | Why first  | Tier |
| -------------------------------------------- | ---------------------- | ------------------------------------------------ | ---------- | ---- |
| `taipei_sunset_matches_reference`            | 台北的日落時刻         | 與 2026-12-28T09:13Z 相差 ≤ 2 分鐘               | 準確度防護 | unit |
| `london_midsummer_has_no_astronomical_night` | 夏季高緯度沒有天文暗夜 | 暮光結束、曙光開始為 `null`；日落、日出非 `null` | 空值路徑   | unit |
| `full_moon_is_named_and_fully_lit`           | 月相                   | 2027-01-22T12:18Z → `full`、照亮比例 > 0.99      | 月相對應   | unit |
| `night_band_is_decorative`                   | 時間帶為輔助圖形       | 時間帶存在且 `aria-hidden`；六個時刻都有文字     | 無障礙     | e2e  |

### Requirement: 今晚可見的行星

| Test name                            | Scenario           | Assertion                                               | Why first | Tier |
| ------------------------------------ | ------------------ | ------------------------------------------------------- | --------- | ---- |
| `lists_planets_visible_from_taipei`  | 列出符合條件的行星 | 含金星、火星、木星；仰角 ≥ 10；最佳時刻在日落與日出之間 | 主要路徑  | unit |
| `excludes_planets_below_ten_degrees` | 排除看不到的行星   | 同一晚以獨立取樣確認未列出的行星最大仰角 < 10           | 防止誤報  | unit |

### Requirement: 即時星圖

| Test name                               | Scenario               | Assertion                                                       | Why first                    | Tier |
| --------------------------------------- | ---------------------- | --------------------------------------------------------------- | ---------------------------- | ---- |
| `chart_uses_current_time_at_night`      | 夜間顯示此刻星空       | 12/28 20:00 → `isLive` 為真、時刻等於造訪時刻、獵戶座標籤 x < 0 | 主要路徑與左右方向           | unit |
| `chart_uses_tonight_during_daytime`     | 白天顯示今晚星空       | 12/28 12:30 → `isLive` 為假、時刻晚於日落                       | 白天造訪占多數               | unit |
| `chart_keeps_all_objects_inside_circle` | 地平線以下的天體不出現 | 台北與雪梨、數個時刻 → 所有座標距圓心 ≤ 100                     | 投影正確性                   | unit |
| `planet_labels_stay_inside_chart`       | 標籤不超出星圖         | 右緣行星且候選位置都被占用 → 標籤方框仍在圓內                   | 傍晚西側低空的水星與新月常見 | unit |

### Requirement: 可直接引用的文字摘要

| Test name                            | Scenario                   | Assertion                                           | Why first      | Tier |
| ------------------------------------ | -------------------------- | --------------------------------------------------- | -------------- | ---- |
| `home_html_contains_tonight_summary` | 不執行 JavaScript 也有答案 | 直接請求 `/` 與 `/en` → HTML 含城市名、月相名與摘要 | AEO 的核心承諾 | e2e  |
| `sky_chart_has_accessible_name`      | 星圖有替代文字             | `getByRole("img", { name: /台北/ })` 可見           | 無障礙         | e2e  |

## search-discovery

### Requirement: 頁面中繼資料

| Test name                                              | Scenario           | Assertion                                               | Why first    | Tier |
| ------------------------------------------------------ | ------------------ | ------------------------------------------------------- | ------------ | ---- |
| `build_meta_creates_absolute_canonical_and_alternates` | 中文首頁的中繼資料 | origin + `/` → canonical、三個 alternate、`og:url` 正確 | 全站共用函式 | unit |
| `home_head_ignores_city_in_canonical`                  | 中文首頁的中繼資料 | 請求 `/?city=tokyo` → canonical 結尾為 `/`、不含 `city` | 防止重複內容 | e2e  |
| `english_home_has_english_metadata`                    | 英文首頁的中繼資料 | 請求 `/en` → canonical 結尾為 `/en`、標題含 Skywell     | 語系對應     | e2e  |

### Requirement: 結構化資料

| Test name                  | Scenario     | Assertion                                                   | Why first                        | Tier |
| -------------------------- | ------------ | ----------------------------------------------------------- | -------------------------------- | ---- |
| `home_has_website_json_ld` | 首頁 JSON-LD | `/en` 的 JSON-LD 可解析，`@type`、`name`、`inLanguage` 正確 | 結構化資料語法錯誤不會有畫面徵兆 | e2e  |

### Requirement: 探索檔案

| Test name                                          | Scenario                       | Assertion                                                     | Why first | Tier |
| -------------------------------------------------- | ------------------------------ | ------------------------------------------------------------- | --------- | ---- |
| `sitemap_lists_public_pages_in_each_locale`        | Sitemap 列出每個語系的公開頁面 | loader 回應為 XML；含 `/` 與 `/en`；不含 `login`、`dashboard` | 主要路徑  | unit |
| `robots_disallows_private_pages_and_links_sitemap` | Robots 允許公開頁面            | 含 `Allow: /`、四個 Disallow、絕對 sitemap 網址               | 主要路徑  | unit |
| `llms_text_describes_public_pages`                 | llms.txt 說明網站內容          | `text/plain`；第一行為 `# ` 加網站名稱；含每頁絕對網址與說明  | 主要路徑  | unit |

## site-shell

### Requirement: 全站框架

| Test name                             | Scenario                   | Assertion                                                           | Why first | Tier |
| ------------------------------------- | -------------------------- | ------------------------------------------------------------------- | --------- | ---- |
| `pages_show_header_and_footer`        | 一般頁面顯示框架           | `/` 有 banner、contentinfo；品牌連結 `href="/"`；頁尾有資料來源連結 | 主要路徑  | e2e  |
| `english_brand_links_to_english_home` | 英文頁面的品牌連結維持英文 | `/en/login` 的 Skywell 連結指向 `/en`                               | 語系保留  | e2e  |
| `not_found_page_keeps_shell`          | 找不到頁面時保留框架       | `/not/a/page` 狀態 404，有頁首、頁尾與回首頁連結                    | 錯誤路徑  | e2e  |

### Requirement: 亮色與暗色主題

| Test name                               | Scenario           | Assertion                                                           | Why first  | Tier |
| --------------------------------------- | ------------------ | ------------------------------------------------------------------- | ---------- | ---- |
| `theme_follows_system_by_default`       | 預設跟隨系統       | `colorScheme: dark` → `html` 有 `dark` class                        | 預設行為   | e2e  |
| `theme_choice_survives_reload`          | 手動切換並保留選擇 | 系統暗色下選亮色並重新載入 → 沒有 `dark` class、沒有 hydration 錯誤 | 狀態保存   | e2e  |
| `text_contrast_meets_aa_in_both_themes` | 兩種主題的文字對比 | 讀取計算後顏色，內文與次要文字對比度 ≥ 4.5                          | 可讀性防護 | e2e  |

### Requirement: 鍵盤與小螢幕可用性

| Test name                       | Scenario         | Assertion                              | Why first      | Tier |
| ------------------------------- | ---------------- | -------------------------------------- | -------------- | ---- |
| `skip_link_moves_focus_to_main` | 跳至主要內容     | Tab、Enter → 焦點在 `main`             | 鍵盤操作       | e2e  |
| `page_fits_small_screen`        | 小螢幕不水平捲動 | 360px 寬 → `scrollWidth <= innerWidth` | 手機為主要流量 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
