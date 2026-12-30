# Execution Plan: add-sky-at-time

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit.

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale                     |
| ----- | ------ | ----------------------------- |
| 1     | §1     | 頁面與 API 都依賴共用的計算   |
| 2     | §2     | 先完成新頁面                  |
| 3     | §3     | 行星頁獨立，沿用日期欄位      |
| 4     | §4     | API、選單與網站地圖引用新頁面 |

## Independence proof

每一批只有一組，沒有同時修改同一個檔案的可能。

### Batch 1

| Group | Depends on | File set                              |
| ----- | ---------- | ------------------------------------- |
| §1    | (none)     | `apps/web/src/lib/astronomy/sky-*.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 2

| Group | Depends on | File set                                                                                              |
| ----- | ---------- | ----------------------------------------------------------------------------------------------------- |
| §2    | §1         | `apps/web/src/routes/($lang).sky/**`, `apps/web/src/locales/*/sky-page.ts`, `apps/web/e2e/sky.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 3

| Group | Depends on | File set                                                                      |
| ----- | ---------- | ----------------------------------------------------------------------------- |
| §3    | §1         | `apps/web/src/routes/($lang).planets/**`, `apps/web/src/locales/*/planets.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 4

| Group | Depends on | File set                                                                                                            |
| ----- | ---------- | ------------------------------------------------------------------------------------------------------------------- |
| §4    | §2, §3     | `apps/web/src/lib/agent/**`, `apps/web/src/lib/{navigation,site-pages}.ts`, `apps/web/src/routes/($lang)._index/**` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.
