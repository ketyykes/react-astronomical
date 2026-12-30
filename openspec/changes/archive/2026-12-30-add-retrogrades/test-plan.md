# Test Plan: add-retrogrades

## planet-guide

| Test name                                   | Scenario           | Assertion                                 | Why first        | Tier |
| ------------------------------------------- | ------------------ | ----------------------------------------- | ---------------- | ---- |
| `mercury_retrogrades_match_published_times` | 下一次水星逆行     | 和公開時刻相差 5 分鐘以內；結束後換下一次 | 數字不能錯       | unit |
| `planets_page_explains_retrograde`          | 正在逆行、當地日期 | 兩種句子、不同城市的日期                  | 使用者看到的答案 | unit |
