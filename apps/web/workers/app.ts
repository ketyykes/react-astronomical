import { createRequestHandler, RouterContextProvider } from "react-router";
import * as serverBuild from "virtual:react-router/server-build";

import { type RateLimiter, rateLimiterContext } from "@/lib/agent/rate-limit.server";
import { SERVER_NOW_METRIC } from "@/lib/server-clock";
import { WARM_UP_ORIGIN } from "@/lib/warm-up-origin";

import { serveWithPageCache } from "./page-cache";
import { warmUp } from "./warm-up";

// 名稱與 packages/infra/alchemy.run.ts 相同
interface Env {
  AGENT_RATE_LIMITER?: RateLimiter;
}

// 由 vite.config.ts 在每次建置時填入
declare const BUILD_ID: string;

// 靜態匯入：載入整個網站的程式要數百毫秒，放在啟動階段才不會算進第一個請求的 CPU 時間；
// 若在請求裡才載入，超過額度被中止後，下一個請求又要從頭載入
const requestHandler = createRequestHandler(serverBuild, import.meta.env.MODE);

// 首頁用到最多的共用元件與天文計算
const restoreTimers = warmUp(["/", "/lab"], (path) =>
  requestHandler(new Request(`${WARM_UP_ORIGIN}${path}`), new RouterContextProvider()),
);

export default {
  async fetch(request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    restoreTimers();
    const now = Date.now();
    const response = await serveWithPageCache(request, {
      // Workers 的全域快取，瀏覽器的型別沒有 default
      cache: (caches as unknown as { default?: Cache }).default,
      buildId: BUILD_ID,
      waitUntil: (promise) => ctx.waitUntil(promise),
      render: (request) => {
        const context = new RouterContextProvider();
        context.set(rateLimiterContext, env.AGENT_RATE_LIMITER ?? null);
        return requestHandler(request, context);
      },
    });
    // 頁面可能是幾分鐘前產生的，瀏覽器據此算出現在的時刻
    if (response.headers.get("Content-Type")?.startsWith("text/html")) {
      response.headers.set("Server-Timing", `${SERVER_NOW_METRIC};dur=${now}`);
    }
    return response;
  },
};
