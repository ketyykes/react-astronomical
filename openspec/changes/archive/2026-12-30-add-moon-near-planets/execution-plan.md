# Execution Plan: add-moon-near-planets

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit.

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale                      |
| ----- | ------ | ------------------------------ |
| 1     | §1     | 其他都依賴共用的計算與資料     |
| 2     | §2     | 先讓月相頁與行星頁的說法一致   |
| 3     | §3     | 天象清單沿用同一套計算         |
| 4     | §4     | API 與瀏覽器測試引用前面的結果 |

## Independence proof

每一批只有一組，沒有同時修改同一個檔案的可能。
