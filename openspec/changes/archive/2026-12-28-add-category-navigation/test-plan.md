# Test Plan: add-category-navigation

## site-shell

### Requirement: 主導覽

| Test name                                | Scenario           | Assertion                                                                                                    | Why first        | Tier |
| ---------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------ | ---------------- | ---- |
| `every_public_page_is_in_one_category`   | 新增頁面時漏掉分類 | 公開頁面（小工具與開發者頁除外）各恰好出現一次；中英文的名稱與說明都有；失敗時列出路徑                       | 防止頁面沒有入口 | unit |
| `category_opens_with_mouse_and_keyboard` | 展開分類           | 滑過、點擊、Enter 都能展開；方向鍵與 Tab 可到每一項；Escape 關閉並把焦點還給分類                             | 主要操作         | e2e  |
| `navigation_marks_current_section`       | 標示目前單元       | `/eclipses`、其專頁、`/en/constellations/ori` 與 `/`：所屬分類有標示，展開後只有一項是 `aria-current="page"` | 知道自己在哪     | e2e  |
| `navigation_fits_every_width`            | 小螢幕導覽         | 320 到 1536 寬、中英文：1023 以下只有漢堡按鈕，1024 以上只有分類列；頁首不折行，頁面沒有水平捲動             | 版面             | e2e  |
| `navigation_keeps_city`                  | 保留觀測城市       | 從分類列與漢堡選單前往，只保留城市與語系，選單關閉                                                           | 既有行為         | e2e  |

### Requirement: 漢堡選單

| Test name                              | Scenario             | Assertion                                                                           | Why first        | Tier |
| -------------------------------------- | -------------------- | ----------------------------------------------------------------------------------- | ---------------- | ---- |
| `mobile_menu_traps_and_restores_focus` | 開啟與關閉           | 開啟後焦點在選單內且 Tab 不會離開；Escape、關閉鈕與點背景都會關閉並還原焦點；有名稱 | 無障礙           | e2e  |
| `mobile_menu_navigates_and_closes`     | 選擇頁面、轉成寬螢幕 | 選擇後到達該頁、選單關閉、頁面可捲動；開啟時加寬視窗會關閉                          | 換頁後卡住最常見 | e2e  |
| `mobile_menu_scrolls_on_short_screens` | 很矮或很窄的螢幕     | 320×480 可捲到最後一項；每個連結至少 44px 高；沒有水平溢出                          | 小手機           | e2e  |

### Requirement: 頁尾的頁面索引

| Test name                         | Scenario        | Assertion                                                       | Why first  | Tier |
| --------------------------------- | --------------- | --------------------------------------------------------------- | ---------- | ---- |
| `page_index_works_without_script` | 沒有 JavaScript | 沒有選單按鈕，「所有頁面」移到索引，可前往火星頁                | 不比現在差 | e2e  |
| `html_links_to_every_public_page` | 搜尋引擎與代理  | `/`、`/en/lab` 與一個專頁的 HTML 含所有公開頁面的連結，語系正確 | AEO 與 SEO | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
