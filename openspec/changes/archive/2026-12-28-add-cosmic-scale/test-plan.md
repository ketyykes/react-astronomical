# Test Plan: add-cosmic-scale

## cosmic-scale

### Requirement: 依比例縮放

| Test name                           | Scenario         | Assertion                                                                             | Why first    | Tier |
| ----------------------------------- | ---------------- | ------------------------------------------------------------------------------------- | ------------ | ---- |
| `scale_data_is_ordered_and_sourced` | 每一站的說明     | 由小到大、沒有重複，都有 https 來源與中英文；相鄰的不超過 100 倍；太陽是地球的 109 倍 | 資料正確     | unit |
| `visible_objects_keep_true_ratio`   | 縮放             | 任一比例下，畫面上任兩個物體的直徑比與實際相同；頭尾有界線                            | 核心承諾     | unit |
| `zoom_controls_change_scale`        | 縮放、前往某一站 | 滑桿、按鈕、鍵盤、Ctrl＋滾輪、雙指都會縮放；選太陽後數字與網址正確；直接開啟相同      | 主要流程     | e2e  |
| `page_scrolls_over_chart`           | 頁面捲動         | 滾輪與直向觸控照常捲動頁面                                                            | 常見的壞體驗 | e2e  |

### Requirement: 每一站的說明

| Test name                                   | Scenario        | Assertion                               | Why first | Tier |
| ------------------------------------------- | --------------- | --------------------------------------- | --------- | ---- |
| `scale_list_is_complete_without_javascript` | 沒有 JavaScript | 完整清單、大小與倍數；Markdown 版本也有 | AEO       | e2e  |

### Requirement: 把地球縮小

| Test name                       | Scenario   | Assertion                                                                | Why first | Tier |
| ------------------------------- | ---------- | ------------------------------------------------------------------------ | --------- | ---- |
| `shrunk_earth_scales_neighbors` | 地球是彈珠 | 1.6 公分 → 月球 4.4 公釐、48 公分；太陽 1.7 公尺、188 公尺；單位自動選擇 | 換算正確  | unit |

### Requirement: 偏好與替代

| Test name                       | Scenario | Assertion                                                  | Why first | Tier |
| ------------------------------- | -------- | ---------------------------------------------------------- | --------- | ---- |
| `scale_respects_reduced_motion` | 減少動態 | 立即到位；報讀文字為目前的物體與大小，縮放過程中不連續播報 | 無障礙    | e2e  |

### Requirement: 可被找到

| Test name                          | Scenario     | Assertion                                                              | Why first | Tier |
| ---------------------------------- | ------------ | ---------------------------------------------------------------------- | --------- | ---- |
| `scale_page_is_linked_and_indexed` | 從實驗室進入 | 實驗室與首頁有連結；網站地圖、`llms.txt`、標題、描述、常見問題與分享圖 | 流量來源  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
