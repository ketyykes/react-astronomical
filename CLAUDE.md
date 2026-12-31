# react-astronomical

天文主題網站「觀天 Skywell」，提供今晚星空、日月食、流星雨、月相、行星、太空站、發射、探測器、火星與宇宙實驗室，並有公開 API 與 MCP。pnpm monorepo，部署在 Cloudflare Workers。環境變數、CI/CD 與部署的細節見 `README.md`。

## 溝通

- 一律使用繁體中文（台灣用語）回覆，包含 commit 訊息與 PR 說明。
- 用「程式碼、網路、記憶體、函式、資料、陣列、物件、變數」，不用簡體中文或中國大陸用語。

## 工作原則

- 動手前先說明假設；需求有多種解讀或不清楚時先問，不要猜。
- 只寫解決問題所需的最少程式碼，不加沒被要求的功能或抽象層。
- 只改必要的地方，不順手重構或調整無關的程式碼與格式，沿用既有風格。
- 先定義完成條件，做完要實際驗證。
- 新增或修改畫面前先讀 `DESIGN.md` 並遵守；設計系統有變動時一併更新它。

## 編碼風格

- 註解使用繁體中文，程式碼命名使用英文。
- 型別用 PascalCase，變數與函式用 camelCase，檔名用 kebab-case。
- 清晰優先於精簡；避免巢狀三元運算子，改用 if/else。
- 使用函式庫、框架或 CLI 前先查最新文件（有 Context7 時優先使用），不要只憑記憶。

## 專案結構

- `apps/web`：前端，React Router（framework mode、SSR）、Tailwind CSS
- `apps/server`：後端 API，Hono
- `packages/ui`：共用的 shadcn/ui 元件與樣式
- `packages/auth`、`packages/db`：Better Auth、Drizzle 與 D1
- `packages/infra`：Alchemy 部署設定
- `openspec/`：功能規格。新功能走 proposal → apply → verify → archive
- `apps/web/src/lib/agent`：公開 API、OpenAPI 與 MCP 共用的資源登錄表，新增資料只需在這裡登錄

## Colocation（檔案放置）

- 頁面放在 `apps/web/src/routes/($lang).<頁面>/route.tsx`，專屬元件放同資料夾的 `components/`。
- 先就近放在頁面內，第二個頁面也要用時，才移到 `src/components/`、`src/hooks/` 或 `src/lib/`。
- 共用層不可 import 頁面內的檔案，頁面之間也不可互相 import。
- 簡單頁面只要 `route.tsx`，不要預先建立空資料夾。

## 多國語系

- 語系由網址決定：繁體中文（預設）`/login`，英文 `/en/login`。
- 畫面文字不可寫死，一律放在 `apps/web/src/locales/<語系>/<頁面>.ts`，跨頁共用的放 `common.ts`；`zh-TW` 與 `en` 要同時更新。
- 站內連結與導向使用 `useLocale()` 的 `toLocalizedPath("/login")`。

## 限制

- 保留 Better Auth、登入頁與 dashboard，之後可能會用到；不要移除，也不要主動擴充。
- 表單使用 React Hook Form 搭配 Zod，不用 TanStack Form。
- 這是公開 repo，不可 commit 金鑰、token 或 `.env`。
- 暫時不做需要人工持續更新的內容，例如封路與開放時間、太空站組員、探測器現況、未來任務時間、新聞或部落格；改放官方連結。只保留自動計算、自動抓取的資料，以及每年查證一次的登陸地點、大型小行星名單、系外行星（總數與研究現況）、太空史的紀錄與觀賞地點的官方連結。要恢復時由使用者決定。

## 常用指令

```bash
pnpm install
pnpm run dev:web    # 只啟動前端
pnpm run check      # 格式、lint 與型別檢查
pnpm run test       # 單元測試
pnpm run build
pnpm run test:e2e   # 首次執行前：pnpm --filter web exec playwright install chromium
pnpm exec vp check --fix   # 自動修正格式
```

GitHub Actions 只負責部署，不跑檢查，所以 push 到 `develop` 前要在本地通過：

1. `check`、`test`、`build` 與 `test:e2e`。單元測試在根目錄執行。
2. 啟動網站，用瀏覽器實際操作改到的頁面與首頁，看過亮色、暗色、手機與桌機畫面，且主控台沒有錯誤。

部署環境使用 Node.js 26。

## Git 與部署

- commit 使用 Conventional Commits，例如 `feat(web): 加入月相元件`。
- 從 `develop` 開分支，完成後在本地合併回 `develop`，在合併後的版本通過上述檢查才 push；不需要開 PR，不可強制推送。
- push 到 `develop` 會直接部署預覽版，部署後要打開預覽版確認正常；`main` 與正式區由使用者手動處理。
- 部署一律交給 GitHub Actions，不要在本機或雲端執行 `deploy`、`destroy`。
- 不可刪除 Cloudflare 上的 `alchemy-state-store` Worker 與 Secrets Store 裡 `AlchemyStateStore` 開頭的金鑰，原因見 `README.md`。
