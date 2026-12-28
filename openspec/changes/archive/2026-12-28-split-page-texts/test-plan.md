# Test Plan: split-page-texts

## site-shell

### Requirement: 頁面只載入需要的文字

| Test name                             | Scenario             | Assertion                                                                        | Why first    | Tier        |
| ------------------------------------- | -------------------- | -------------------------------------------------------------------------------- | ------------ | ----------- |
| `routes_register_every_text_they_use` | 新增頁面時漏掉       | 每個路由用到的分類都有登記；刻意移除一個時測試會失敗並指出位置                   | 防止顯示鍵名 | unit        |
| `pages_download_only_their_texts`     | 第一次開啟頁面、換頁 | 開啟首頁時沒有下載其他頁面的文字；換頁後文字正確、過程中沒有鍵名；主控台沒有錯誤 | 主要目的     | e2e         |
| `server_output_is_unchanged`          | 第一次開啟頁面       | 每個公開頁面的標題、描述與文字和拆分前相同                                       | 不可改變內容 | integration |

`server_output_is_unchanged` 是拆分前後的一次性比對（固定時間，370 項輸出完全相同），沒有留在自動測試裡。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
