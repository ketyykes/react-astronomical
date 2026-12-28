import { createRequestHandler, RouterContextProvider } from "react-router";

import { type RateLimiter, rateLimiterContext } from "@/lib/agent/rate-limit.server";

import { serveWithPageCache } from "./page-cache";

// 名稱與 packages/infra/alchemy.run.ts 相同
interface Env {
  AGENT_RATE_LIMITER?: RateLimiter;
}

// 由 vite.config.ts 在每次建置時填入
declare const BUILD_ID: string;

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  fetch(request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }) {
    return serveWithPageCache(request, {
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
  },
};
