import { createRequestHandler, RouterContextProvider } from "react-router";

import { type RateLimiter, rateLimiterContext } from "@/lib/agent/rate-limit.server";

// 名稱與 packages/infra/alchemy.run.ts 相同
interface Env {
  AGENT_RATE_LIMITER?: RateLimiter;
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  fetch(request: Request, env: Env) {
    const context = new RouterContextProvider();
    context.set(rateLimiterContext, env.AGENT_RATE_LIMITER ?? null);
    return requestHandler(request, context);
  },
};
