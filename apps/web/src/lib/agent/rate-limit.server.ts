import { createContext, type MiddlewareFunction } from "react-router";

// 需與 packages/infra/alchemy.run.ts 的 binding 相同，實際上限由那裡決定
export const RATE_LIMIT_REQUESTS = 60;
export const RATE_LIMIT_PERIOD_SECONDS = 60;

export const RATE_LIMIT_DESCRIPTION = `The JSON API and the MCP server together allow about ${RATE_LIMIT_REQUESTS} requests per minute per IP address.`;
const RATE_LIMITED_MESSAGE = `${RATE_LIMIT_DESCRIPTION} You have exceeded this limit. Try again in ${RATE_LIMIT_PERIOD_SECONDS} seconds.`;

/** Cloudflare Rate Limiting binding 用到的部分 */
export interface RateLimiter {
  limit(options: { key: string; delta?: number }): Promise<{ success: boolean }>;
}

type CountRequests = (request: Request) => number | Promise<number>;

/** 由 Worker 入口放入；本機與 e2e 沒有這個 binding，維持 null */
export const rateLimiterContext = createContext<RateLimiter | null>(null);

/** MCP 的一個請求可以放一批訊息，每則都計入，否則一次能呼叫上百個工具 */
async function countMessages(request: Request): Promise<number> {
  if (request.method !== "POST") {
    return 1;
  }
  try {
    // 複製一份來讀，原本的內容留給 MCP
    const body: unknown = await request.clone().json();
    return Array.isArray(body) ? Math.max(1, body.length) : 1;
  } catch {
    // 不是 JSON 時由 MCP 回應錯誤
    return 1;
  }
}

async function isRateLimited(
  request: Request,
  limiter: RateLimiter | null,
  countRequests: CountRequests,
): Promise<boolean> {
  const ip = request.headers.get("CF-Connecting-IP");
  // CORS 預檢由瀏覽器自動送出，不佔額度
  if (!limiter || !ip || request.method === "OPTIONS") {
    return false;
  }
  try {
    const { success } = await limiter.limit({ key: ip, delta: await countRequests(request) });
    return !success;
  } catch (error) {
    // 限流是保護措施，服務出錯時放行。不記錄 IP
    console.error("Rate limiter failed; the request is allowed", error);
    return false;
  }
}

function createRateLimit(
  createBody: () => unknown,
  countRequests: CountRequests = () => 1,
): MiddlewareFunction<Response> {
  return async ({ request, context }, next) => {
    if (!(await isRateLimited(request, context.get(rateLimiterContext), countRequests))) {
      return next();
    }
    return Response.json(createBody(), {
      status: 429,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Expose-Headers": "Retry-After",
        "Cache-Control": "no-store",
        // binding 不提供剩餘時間，一個完整週期後一定可用
        "Retry-After": String(RATE_LIMIT_PERIOD_SECONDS),
      },
    });
  };
}

// 掛在路由上而不是比對網址：React Router 比對時不分大小寫也會解碼，用網址判斷可以被繞過
export const apiRateLimit = createRateLimit(() => ({
  error: { code: "rate_limited", message: RATE_LIMITED_MESSAGE, details: null },
}));

/** MCP 用戶端以 JSON-RPC 解析錯誤；-32000 起為伺服器自訂的代碼 */
export const mcpRateLimit = createRateLimit(
  () => ({
    jsonrpc: "2.0",
    id: null,
    error: { code: -32_000, message: RATE_LIMITED_MESSAGE, data: { code: "rate_limited" } },
  }),
  countMessages,
);
