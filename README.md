# react-astronomical

This project was created with [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack), a modern TypeScript stack that combines React, React Router, Hono, and more.

## Features

- **TypeScript** - For type safety and improved developer experience
- **React Router** - Declarative routing for React
- **TailwindCSS** - Utility-first CSS for rapid UI development
- **Shared UI package** - shadcn/ui primitives live in `packages/ui`
- **Hono** - Lightweight, performant server framework
- **workers** - Runtime environment
- **Drizzle** - TypeScript-first ORM
- **Cloudflare D1** - Database engine
- **Authentication** - Better-Auth
- **Vite+** - Unified Vite toolchain, workspace task runner, linting, and formatting

## Getting Started

First, install the dependencies:

```bash
pnpm install
```

## Database Setup

This project uses Cloudflare D1 (SQLite) with Drizzle ORM.

Runtime database access uses the Cloudflare `DB` binding from `packages/infra/alchemy.run.ts`. If a local `DATABASE_URL` is present, it is only for database tooling.

Alchemy provisions the D1 database and applies migrations during `deploy`.

1. Generate migration files:

```bash
pnpm run db:generate
```

Then, run the development server:

```bash
pnpm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser to see the web application.
The API is running at [http://localhost:3000](http://localhost:3000).

## UI Customization

React web apps in this stack share shadcn/ui primitives through `packages/ui`.

- Change design tokens and global styles in `packages/ui/src/styles/globals.css`
- Update shared primitives in `packages/ui/src/components/*`
- Adjust shadcn aliases or style config in `packages/ui/components.json` and `apps/web/components.json`

### Add more shared components

Run this from the project root to add more primitives to the shared UI package:

```bash
npx shadcn@latest add accordion dialog popover sheet table -c packages/ui
```

Import shared components like this:

```tsx
import { Button } from "@react-astronomical/ui/components/button";
```

### Add app-specific blocks

If you want to add app-specific blocks instead of shared primitives, run the shadcn CLI from `apps/web`.

## 多國語系（i18n）

使用 react-i18next 與 remix-i18next，語系由網址決定：

- 繁體中文（預設）：`/login`
- 英文：`/en/login`

常用位置：

- 翻譯檔：`apps/web/src/locales/<語系>/<頁面>.ts`，跨頁共用的文字放 `common.ts`。以 `zh-TW` 為準，其他語系缺少或多出 key 時型別檢查會失敗。
- 頁面路由：放在 `apps/web/src/routes/($lang).<頁面>/route.tsx`，頁面專屬元件放同資料夾的 `components/`。
- 站內連結：用 `useLocale()` 的 `toLocalizedPath("/login")` 產生路徑，才會維持目前語系。

## Environment Configuration

Each app owns its environment schema in `.env.schema`. Varlock generates `src/env.ts` during installation. Run `pnpm run env:generate` after changing a schema. Commit schemas, and keep secrets in ignored env files or your deployment platform.

Import the generated `ENV` accessor in application code. Shared database and auth packages receive configuration or initialized clients from the application. See [Varlock's monorepo guide](https://varlock.dev/guides/monorepos/).

For Cloudflare, Alchemy loads and validates deployment inputs with `varlock/auto-load` in its Node/Bun deployment process. Worker code reads native bindings; web clients use the framework's public env API through `src/env.public.ts` where needed. Alchemy supplies resource URLs and managed database credentials. In-Worker Varlock protections are deferred until an official Alchemy integration is available; see [the non-Wrangler deployment guidance](https://varlock.dev/integrations/cloudflare/#non-wrangler-deploy-tools-alchemy-sst-pulumi).

Bun's automatic env loading is disabled in `bunfig.toml`. The framework integration or server bootstrap loads Varlock. Node deployments must include Varlock and its dependencies alongside the app schema.

Run standalone Node/Bun tools that use Varlock from the owning app directory so they load that app's schema and env files. `env:generate` only generates TypeScript files; it does not initialize environment values in a subsequent command.

## Deployment

### Alchemy

- Target: web on Cloudflare + server on Cloudflare
- Configure provider accounts: `cd packages/infra && pnpm exec alchemy profile edit`
- Dev: pnpm run dev
- Deploy: pnpm run deploy
- Destroy: pnpm run destroy

`alchemy profile edit` stores the selected Axiom, Cloudflare, Neon, PlanetScale, and/or Prisma provider profiles under `~/.alchemy`; no provider-specific setup command is required by this scaffold.

Development defaults to `dev_<username>`. Deploy and destroy default to `live_<username>`. Set `ALCHEMY_STAGE` to override the default. For production, run the deploy with an explicit stage from `packages/infra`:

```bash
cd packages/infra && pnpm exec alchemy deploy --stage production
```

### CI/CD (GitHub Actions)

設定檔：`.github/workflows/ci-cd.yml`

| 觸發方式                        | 檢查與測試 | 部署                          |
| ------------------------------- | ---------- | ----------------------------- |
| push `develop`                  | ✅         | 預覽版（stage: `develop`）    |
| push `main`、PR                 | ✅         | 不部署                        |
| 手動執行 workflow，選 `main`    | ✅         | 正式區（stage: `production`） |
| 手動執行 workflow，選 `develop` | ✅         | 重新部署預覽版                |

GitHub repo 需要的設定（Settings → Secrets and variables → Actions）：

| 類型     | 名稱                            | 說明                       |
| -------- | ------------------------------- | -------------------------- |
| Secret   | `CLOUDFLARE_API_TOKEN`          | Cloudflare API token       |
| Secret   | `CLOUDFLARE_ACCOUNT_ID`         | Cloudflare 帳號 ID         |
| Secret   | `DEVELOP_BETTER_AUTH_SECRET`    | 預覽版用，至少 32 字元     |
| Variable | `DEVELOP_CORS_ORIGIN`           | 預覽版的 web 網址          |
| Secret   | `PRODUCTION_BETTER_AUTH_SECRET` | 正式區用，不要與預覽版共用 |
| Variable | `PRODUCTION_CORS_ORIGIN`        | 正式區的 web 網址          |

首次部署前還不知道 web 網址，`*_CORS_ORIGIN` 可先填 `http://localhost:5173`，部署後改成實際網址再手動執行一次 workflow。

### 不可刪除的 Cloudflare 資源

Alchemy 用下列資源記錄已部署的 Worker 與 D1，預覽版與正式區共用。刪除後，下次部署可能會建出新的網址和空的資料庫：

- Worker：`alchemy-state-store`
- Secrets Store：`AlchemyStateStoreToken`、`AlchemyStateStoreEncryptionKey`

若不慎刪除，先不要 push 或重新部署，確認原有資源後再處理。

### Production origins

- Required after the first deploy: set `CORS_ORIGIN` in `apps/server/.env` to the exact deployed web origin, such as `https://app.example.com`, then deploy the server again.

## Git Hooks and Formatting

- Optional native Vite+ hooks: `pnpm run hooks:setup`
- Docs: [Vite+ commit hooks](https://viteplus.dev/guide/commit-hooks)
- Run checks: `pnpm run check`

## Project Structure

```
react-astronomical/
├── apps/
│   ├── web/         # Frontend application (React + React Router)
│   └── server/      # Backend API (Hono)
├── packages/
│   ├── ui/          # Shared shadcn/ui components and styles
│   ├── auth/        # Authentication configuration & logic
│   └── db/          # Database schema & queries
```

## Available Scripts

- `pnpm run dev`: Start all applications in development mode
- `pnpm run build`: Build all applications
- `pnpm run dev:web`: Start only the web application
- `pnpm run dev:server`: Start only the server
- `pnpm run check-types`: Check TypeScript types across all apps
- `pnpm run db:generate`: Generate database client/types
- `pnpm run check`: Run Vite+ format/lint checks and workspace TypeScript checks
- `pnpm run lint`: Run Vite+ lint checks
- `pnpm run format`: Run Vite+ formatting
- `pnpm run staged`: Run Vite+ checks against staged files
- `pnpm run hooks:setup`: Install Vite+ native Git hooks with `vp config`
