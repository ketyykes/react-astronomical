# Test Plan: surface-night-mode

## site-shell

### Requirement: 夜視模式的入口

| Test name                            | Scenario                     | Assertion                                                                                                               | Why first          | Tier |
| ------------------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------ | ---- |
| `home_offers_night_mode_after_dark`  | 天色夠暗後的首頁、白天的首頁 | 天色夠暗的城市在 390×844 不捲動就有至少 44px 高的按鈕，按下後整頁只有紅色、按鈕文字改變；白天的城市沒有按鈕；中英文皆是 | 這次的主要目的     | e2e  |
| `leaving_night_mode_restores_theme`  | 關閉夜視                     | 亮色、暗色、跟隨系統各自切到夜視、重新載入再關閉 → 回到原本的選項；從主題選單進入也一樣；沒有記錄時跟隨系統             | 進得去也要回得來   | e2e  |
| `mobile_menu_toggles_night_mode`     | 從漢堡選單切換               | 任一頁打開選單，第一個項目是夜視按鈕；按下後變成紅色、選單關閉、焦點回到漢堡按鈕                                        | 首頁以外的入口     | e2e  |
| `night_button_hidden_without_script` | 沒有 JavaScript 時不顯示     | 關閉 JavaScript → 天色夠暗的城市沒有夜視按鈕                                                                            | 不顯示按不動的按鈕 | e2e  |

### Requirement: 全站框架

| Test name                             | Scenario                   | Assertion                                                                             | Why first      | Tier |
| ------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------- | -------------- | ---- |
| `pages_show_header_and_footer`        | 一般頁面顯示框架           | 既有測試維持通過                                                                      | 既有行為       | e2e  |
| `english_brand_links_to_english_home` | 英文頁面的品牌連結維持英文 | 既有測試維持通過                                                                      | 既有行為       | e2e  |
| `brand_link_keeps_city`               | 品牌連結保留觀測城市       | `/planets?city=tokyo` → `/?city=tokyo`；英文頁為 `/en?city=tokyo`；沒有城市時仍是 `/` | 這次回報的錯誤 | e2e  |
| `not_found_page_keeps_shell`          | 找不到頁面時保留框架       | 既有測試維持通過                                                                      | 既有行為       | e2e  |

### Requirement: 亮色與暗色主題

| Test name                                  | Scenario             | Assertion                                                                                       | Why first        | Tier |
| ------------------------------------------ | -------------------- | ----------------------------------------------------------------------------------------------- | ---------------- | ---- |
| `theme_follows_system_by_default`          | 預設跟隨系統         | 既有測試維持通過                                                                                | 既有行為         | e2e  |
| `theme_choice_survives_reload`             | 手動切換並保留選擇   | 既有測試維持通過                                                                                | 既有行為         | e2e  |
| `text_contrast_meets_aa_in_both_themes`    | 兩種主題的文字對比   | 既有測試維持通過                                                                                | 既有行為         | e2e  |
| `night_mode_shows_only_red`                | 夜視模式只有紅光     | 既有測試維持通過，包含新的按鈕與圖示                                                            | 不可漏出其他顏色 | e2e  |
| `night_mode_survives_forced_colors`        | 作業系統高對比模式   | 既有測試維持通過                                                                                | 既有行為         | e2e  |
| `dark_theme_applies_before_first_paint`    | 暗色主題不閃白       | 既有測試維持通過                                                                                | 既有行為         | e2e  |
| `night_mode_survives_reload_without_flash` | 夜視模式不閃白       | 既有測試維持通過                                                                                | 既有行為         | e2e  |
| `night_mode_colors_browser_chrome`         | 夜視模式的瀏覽器介面 | 夜視時宣告的顏色與頁面底色相同，重新載入時在第一次繪製前就有；改回其他主題後移除                | 時機容易出錯     | e2e  |
| `theme_controls_are_easy_to_tap`           | 主題選單容易點選     | 語言、主題按鈕與每個選項至少 44px 高，選項文字 16px；夜視與暗色的圖示不同；320px 寬頁首仍是一列 | 這次的目的之一   | e2e  |

### Requirement: 主導覽

| Test name                                | Scenario           | Assertion                                                                               | Why first      | Tier |
| ---------------------------------------- | ------------------ | --------------------------------------------------------------------------------------- | -------------- | ---- |
| `category_opens_with_mouse_and_keyboard` | 展開分類           | 既有測試維持通過                                                                        | 既有行為       | e2e  |
| `click_after_hover_keeps_menu_open`      | 滑過展開後再點     | 停 0.1 與 0.8 秒後點 → 維持展開，再點才關閉；移到另一類再點也一樣；觸控與鍵盤每次都切換 | 這次回報的錯誤 | e2e  |
| `navigation_marks_current_section`       | 標示目前單元       | 既有測試維持通過                                                                        | 既有行為       | e2e  |
| `navigation_fits_every_width`            | 小螢幕導覽         | 既有測試維持通過                                                                        | 既有行為       | e2e  |
| `navigation_keeps_city`                  | 保留觀測城市       | 既有測試維持通過                                                                        | 既有行為       | e2e  |
| `every_public_page_is_in_one_category`   | 新增頁面時漏掉分類 | 既有測試維持通過                                                                        | 既有行為       | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
