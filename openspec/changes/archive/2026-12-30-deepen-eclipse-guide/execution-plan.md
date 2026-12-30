# Execution Plan: deepen-eclipse-guide

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit.

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale                 |
| ----- | ------ | ------------------------- |
| 1     | §1     | 頁面與 API 都用到這些資料 |
| 2     | §2     | 列表頁                    |
| 3     | §3     | 專頁與地圖                |
| 4     | §4     | API 引用前面的結果        |

## Independence proof

每一批只有一組，沒有同時修改同一個檔案的可能。
