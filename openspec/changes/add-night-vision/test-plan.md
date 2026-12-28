# Test Plan: add-night-vision

## site-shell

### Requirement: 亮色與暗色主題

| Test name                                               | Scenario           | Assertion                                                                      | Why first                  | Tier |
| ------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------ | -------------------------- | ---- |
| `night_mode_shows_only_red`                             | 夜視模式只有紅光   | 首頁、蟲洞、時間膨脹、太空站頁截圖抽樣：每個像素的綠、藍 ≤ 2，紅色最大值 ≥ 200 | 核心承諾，任何漏光都要失敗 | e2e  |
| `night_mode_text_is_readable`                           | 夜視模式只有紅光   | 以截圖取樣計算內文與次要文字的對比                                             | 單色容易太暗               | e2e  |
| `night_mode_survives_reload_without_flash`              | 夜視模式不閃白     | 重新載入與換頁後 class 於第一次繪製前就存在，沒有 hydration 錯誤               | 閃一次白光就前功盡棄       | e2e  |
| `night_mode_layer_extends_past_viewport_without_scroll` | 夜視模式只有紅光   | 圖層超出視窗四邊，頁面捲動寬高不變                                             | 手機網址列收合時漏光       | e2e  |
| `lunar_shadow_outlines_are_visible`                     | 夜視模式只有紅光   | 月食專頁兩圈影子邊界線對比至少 3:1                                             | 內文會提到這兩圈線         | e2e  |
| `night_mode_survives_forced_colors`                     | 作業系統高對比模式 | 深色與淺色 forced-colors 下，紅色最大值 ≥ 200，綠、藍 ≤ 2                      | 全黑會讓訪客無法切回       | e2e  |
| `dark_theme_applies_before_first_paint`                 | 暗色主題不閃白     | 延遲送出 body 後半時，第一格畫面已是暗色                                       | 夜間瀏覽最常見的干擾       | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test（未變更的情境沿用主規格既有測試）
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
