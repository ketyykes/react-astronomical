# Execution Plan: deepen-moon-guide

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit.

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale                    |
| ----- | ------ | ---------------------------- |
| 1     | §1     | 頁面與 API 都依賴計算與資料  |
| 2     | §2     | 月相頁先定下共用的文字與元件 |
| 3     | §3     | 年份頁沿用月相頁的文字與元件 |
| 4     | §4     | API 與網站地圖引用兩種頁面   |

## Independence proof

每一批只有一組，沒有同時修改同一個檔案的可能。

### Batch 1

| Group | Depends on | File set                                                                                  |
| ----- | ---------- | ----------------------------------------------------------------------------------------- |
| §1    | (none)     | `apps/web/src/lib/astronomy/**`, `apps/web/scripts/generate-{moon-phases,lunar-years}.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 2

| Group | Depends on | File set                                                                                                   |
| ----- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| §2    | §1         | `apps/web/src/routes/($lang).moon._index/**`, `apps/web/src/locales/*/moon.ts`, `apps/web/e2e/moon.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 3

| Group | Depends on | File set                                                                                                  |
| ----- | ---------- | --------------------------------------------------------------------------------------------------------- |
| §3    | §2         | `apps/web/src/routes/($lang).moon.$year/**`, `apps/web/src/locales/*/moon.ts`, `apps/web/e2e/moon.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 4

| Group | Depends on | File set                                                                                                                               |
| ----- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| §4    | §3         | `apps/web/src/lib/agent/**`, `apps/web/src/lib/site-pages.ts`, `apps/web/src/locales/*/{developers,share}.ts`, `apps/web/public/og/**` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.
