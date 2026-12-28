# Design: split-page-texts

## Context

- 文字以 TypeScript 檔案存放，每種語言約 33 個分類；`locales/index.ts` 全部匯入，瀏覽器與伺服器共用。
- 瀏覽器用到它的地方：`entry.client.tsx` 初始化 i18next、各路由的 `meta()`、`lib/seo.ts`、`lib/share-image.ts`，以及以 `useTranslation` 取用的元件。
- React Router 會為目前頁面預先載入路由模組與它的靜態匯入；換頁時先載入路由模組才渲染。
- 2026-12-28 試過「瀏覽器只動態載入目前的語言」：下載量少一半，但要等進入點執行後才開始下載，可操作時間反而晚 0.3 到 0.7 秒，已放棄。

## Goals

- 每頁少下載約 90 KB，可操作時間不變慢

## Non-Goals

- 依語言拆分；兩種語言一起載入，換語言會整頁重新載入
- 改動文字內容或檔案格式

## Decisions

### Decision: 靜態匯入加上登記

**Choice**: 每個分類有一個小模組，匯入兩種語言的檔案並登記到共用的物件；路由以靜態匯入帶入自己需要的分類。i18next 以這個物件初始化，之後登記的分類再加入。伺服器一次登記全部。

**Rationale**: 和路由模組一起預先載入，沒有額外的往返，也不需要 Suspense。

**Alternatives considered**:

- i18next 的動態載入：會多一次往返，或在換頁時暫停畫面
- 把用到的文字放進 HTML：每次都要重新傳送，無法快取

### Decision: 以測試防止漏掉

**Choice**: 單元測試從每個路由沿著匯入關係找出所有瀏覽器會執行的檔案，收集用到的分類，和該路由登記的比對。

**Rationale**: 漏掉時畫面會出現鍵名，必須在部署前就發現。

**Alternatives considered**:

- 只靠 e2e：不一定走得到每個元件

## Risks / Trade-offs

- [Risk] 動到所有路由 → Mitigation: 每處只加一行匯入；整套 e2e 與比對前後的 HTML
- [Risk] 分類之間有共用的常數（例如行星名稱）→ Mitigation: 由打包工具自動抽成共用檔案

## Open Questions

（無）

## Deferred Findings

（無）
