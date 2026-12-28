import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import "varlock/auto-load";

export const db = Cloudflare.D1.Database("database", {
  migrations: "../../packages/db/src/migrations",
});

export const server = Cloudflare.Worker("server", {
  main: "../../apps/server/src/index.ts",
  compatibility: {
    flags: ["nodejs_compat"],
  },
  env: {
    DB: db,
    CORS_ORIGIN: Config.String("CORS_ORIGIN"),
    BETTER_AUTH_SECRET: Config.Redacted("BETTER_AUTH_SECRET"),
    BETTER_AUTH_URL: Cloudflare.Worker.URL,
  },
  dev: {
    port: 3000,
  },
});

export type ServerEnv = Cloudflare.InferEnv<typeof server>;

export default Alchemy.Stack(
  "react-astronomical",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    const serverWorker = yield* server;
    const webWorker = yield* Cloudflare.Website.Vite("web", {
      rootDir: "../../apps/web",
      compatibility: {
        flags: ["nodejs_compat"],
      },
      // 命中時由 Cloudflare 直接回應，不執行 Worker；存多久由 apps/web/workers/page-cache.ts 的標頭決定。
      // 靜態檔的請求也會因此計入 Workers 的請求數。舊版頁面指向的檔案部署後就不存在，不可跨版本沿用
      cache: { enabled: true, crossVersionCache: false },
      env: {
        VITE_SERVER_URL: serverWorker.url.as<string>(),
        // 公開 API 與 MCP 的流量限制，每個 IP 合計。次數與週期需與
        // apps/web/src/lib/agent/rate-limit.server.ts 相同，文件的說明由那裡產生
        AGENT_RATE_LIMITER: Cloudflare.RateLimit("AGENT_RATE_LIMITER", {
          // 相同編號在整個 Cloudflare 帳號內共用計數，正式區與其他環境要分開
          namespaceId: stage === "production" ? 880001 : 880002,
          simple: { limit: 60, period: 60 },
        }),
      },
      dev: {
        port: 5173,
      },
    });

    return {
      web: webWorker.url,
      server: serverWorker.url,
    };
  }),
);
