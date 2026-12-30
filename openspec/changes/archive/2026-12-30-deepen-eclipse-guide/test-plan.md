# Test Plan: deepen-eclipse-guide

## eclipse-catalog

| Test name                        | Scenario             | Assertion                                                | Why first        | Tier |
| -------------------------------- | -------------------- | -------------------------------------------------------- | ---------------- | ---- |
| `next_total_eclipse_by_city`     | 台北、雪梨           | 和重新計算相同；自轉差 1 分鐘仍成立；2070 年和 NASA 相符 | 說錯就是幾十年   | unit |
| `list_shows_visible_by_default`  | 只看所選城市看得到的 | 預設沒有看不到的；寫出另外幾次；可切換                   | 預設改變         | unit |
| `city_total_eclipse_is_answered` | 台北、雪梨           | 三種句子，中英文                                         | 使用者看到的答案 | unit |
| `api_lists_next_total_eclipse`   | 雪梨                 | 和頁面相同                                               | 對外的契約       | unit |

## eclipse-detail

| Test name                    | Scenario             | Assertion                    | Why first        | Tier |
| ---------------------------- | -------------------- | ---------------------------- | ---------------- | ---- |
| `safety_follows_visibility`  | 看得到、看不到、月食 | 答案裡有沒有提醒；區塊的順序 | 安全             | unit |
| `totality_cities_match_nasa` | 路克索               | 全食長度與時刻               | 數字要對         | unit |
| `totality_cities_are_listed` | 路克索               | 頁面列出城市、時刻與長度     | 使用者看到的內容 | unit |

## eclipse-map

| Test name                        | Scenario     | Assertion              | Why first              | Tier |
| -------------------------------- | ------------ | ---------------------- | ---------------------- | ---- |
| `map_starts_at_the_city_maximum` | 起始時刻     | 倫敦停在倫敦的最大食分 | 原本停在已經結束的時刻 | e2e  |
| `hidden_place_has_no_times`      | 帶外與看不到 | 只有原因，沒有表格     | 原本是一排空白         | e2e  |
