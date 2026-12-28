# Test Plan: add-embed-widgets

## embed-widgets

### Requirement: 小工具

| Test name                            | Scenario     | Assertion                                                                                   | Why first    | Tier |
| ------------------------------------ | ------------ | ------------------------------------------------------------------------------------------- | ------------ | ---- |
| `moon_widget_matches_moon_page`      | 今天的月相   | 月相、比例與下一次滿月和月相頁的資料相同；中英文；無效的城市與主題使用預設                  | 資料一致     | unit |
| `events_widget_matches_home_page`    | 接下來的天象 | 三項的名稱、日期與天數和首頁相同；連結帶城市與語言                                          | 資料一致     | unit |
| `widgets_fit_narrow_and_wide_frames` | 窄欄位、亮暗 | 在另一個網域的頁面以 iframe 嵌入，200 到 600 像素寬都沒有捲軸；三種主題的底色正確；對比足夠 | 實際使用情境 | e2e  |

### Requirement: 輕量且尊重隱私

| Test name                     | Scenario | Assertion                                                              | Why first    | Tier |
| ----------------------------- | -------- | ---------------------------------------------------------------------- | ------------ | ---- |
| `widget_is_small_and_private` | 載入     | 小於 15 KB，沒有 script、外部資源與 cookie；有 `noindex`；快取 10 分鐘 | 承諾不可違反 | unit |

### Requirement: 取得程式碼

| Test name                              | Scenario        | Assertion                                                  | Why first | Tier |
| -------------------------------------- | --------------- | ---------------------------------------------------------- | --------- | ---- |
| `widget_code_can_be_copied_and_used`   | 複製            | 選擇後預覽與程式碼同步；把複製的內容放進空白頁可以正常顯示 | 主要流程  | e2e  |
| `widget_page_works_without_javascript` | 沒有 JavaScript | 有預覽與可以選取的程式碼                                   | 基本可用  | e2e  |

### Requirement: 可被找到

| Test name                           | Scenario   | Assertion                                                                      | Why first | Tier |
| ----------------------------------- | ---------- | ------------------------------------------------------------------------------ | --------- | ---- |
| `widget_page_is_linked_and_indexed` | 從頁尾進入 | 頁尾與開發者頁有連結；網站地圖、`llms.txt`、標題與描述；網站地圖沒有小工具本身 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
