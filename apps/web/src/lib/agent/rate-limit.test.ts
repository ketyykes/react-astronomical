import { readFileSync } from "node:fs";

import { Client, SdkHttpError, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { RouterContextProvider } from "react-router";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import {
  RATE_LIMIT_PERIOD_SECONDS,
  RATE_LIMIT_REQUESTS,
  type RateLimiter,
  rateLimiterContext,
} from "@/lib/agent/rate-limit.server";
import resources from "@/locales/all.server";
import * as api from "@/routes/api.v1.$";
import { loader as llmsLoader } from "@/routes/llms[.]txt";
import * as mcp from "@/routes/mcp";
import { loader as openApiLoader } from "@/routes/openapi[.]json";

const ORIGIN = "https://example.com";
const IP = "203.0.113.7";

/** 與 Cloudflare 的 binding 相同：依鍵計數，超過上限時 success 為 false */
function createLimiter(limit = RATE_LIMIT_REQUESTS) {
  const counts = new Map<string, number>();
  return {
    counts,
    limit: vi.fn(async ({ key, delta = 1 }: { key: string; delta?: number }) => {
      const count = counts.get(key) ?? 0;
      counts.set(key, count + delta);
      return { success: count < limit };
    }),
  };
}

function createRequest(path: string, ip: string | null = IP, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (ip) {
    headers.set("CF-Connecting-IP", ip);
  }
  return new Request(`${ORIGIN}${path}`, { ...init, headers });
}

/** 和 React Router 一樣先執行路由的 middleware，再執行 loader 或 action */
async function handle(request: Request, limiter: RateLimiter | null) {
  const { pathname } = new URL(request.url);
  const context = new RouterContextProvider();
  if (limiter) {
    context.set(rateLimiterContext, limiter);
  }
  const isMcp = pathname === "/mcp";
  const params = { "*": pathname.replace("/api/v1/", "") };
  const next = async (): Promise<Response> => {
    if (isMcp) {
      return request.method === "OPTIONS" ? mcp.loader({ request }) : mcp.action({ request });
    }
    return api.loader({ request, params });
  };
  const [middleware] = isMcp ? mcp.middleware : api.middleware;
  const args = { request, context, params, url: new URL(request.url), pattern: pathname };
  return (await middleware(args, next)) as Response;
}

describe("流量限制", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("requests_within_limit_pass", async () => {
    const limiter = createLimiter();
    for (let count = 0; count < RATE_LIMIT_REQUESTS; count++) {
      expect((await handle(createRequest("/api/v1/moon"), limiter)).status).toBe(200);
    }
    expect([...limiter.counts]).toEqual([[IP, RATE_LIMIT_REQUESTS]]);
  });

  test("requests_over_limit_get_429", async () => {
    const response = await handle(createRequest("/api/v1/moon"), createLimiter(0));

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe(String(RATE_LIMIT_PERIOD_SECONDS));
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(response.headers.get("Access-Control-Expose-Headers")).toBe("Retry-After");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      error: {
        code: "rate_limited",
        message: expect.stringMatching(/60 requests per minute.*Try again in 60 seconds/),
        details: null,
      },
    });
  });

  test("limits_are_separate_per_ip", async () => {
    const limiter = createLimiter(1);
    expect((await handle(createRequest("/api/v1/moon"), limiter)).status).toBe(200);
    expect((await handle(createRequest("/api/v1/moon"), limiter)).status).toBe(429);
    expect((await handle(createRequest("/api/v1/moon", "198.51.100.4"), limiter)).status).toBe(200);
  });

  test("api_and_mcp_share_one_limit", async () => {
    const limiter = createLimiter(1);
    expect((await handle(createRequest("/api/v1/moon"), limiter)).status).toBe(200);

    const response = await handle(createRequest("/mcp", IP, { method: "POST" }), limiter);
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe(String(RATE_LIMIT_PERIOD_SECONDS));
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    // JSON-RPC 的錯誤格式，用戶端才解析得出來
    expect(await response.json()).toEqual({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32_000,
        message: expect.stringMatching(/Try again in 60 seconds/),
        data: { code: "rate_limited" },
      },
    });
  });

  test("requests_pass_without_limiter", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    // 本機與 e2e 沒有 binding
    expect((await handle(createRequest("/api/v1/moon"), null)).status).toBe(200);
    // 不是由 Cloudflare 轉送的請求沒有 IP
    const unused = createLimiter(0);
    expect((await handle(createRequest("/api/v1/moon", null), unused)).status).toBe(200);
    expect(unused.limit).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();

    const broken = { limit: vi.fn(() => Promise.reject(new Error("service unavailable"))) };
    expect((await handle(createRequest("/api/v1/moon"), broken)).status).toBe(200);
    expect(logError).toHaveBeenCalledOnce();
    // 不記錄 IP
    expect(JSON.stringify(logError.mock.calls)).not.toContain(IP);
  });

  test("mcp_batch_counts_every_message", async () => {
    const limiter = createLimiter();
    const send = (body: string) => {
      const headers = {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      };
      return handle(createRequest("/mcp", IP, { method: "POST", headers, body }), limiter);
    };
    const call = {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_moon", arguments: {} },
    };

    // 一個請求放多個呼叫時，每個都計入
    const batch = Array.from({ length: 5 }, (_, id) => ({ ...call, id }));
    const response = await send(JSON.stringify(batch));
    expect(response.status).toBe(200);
    // 計數時讀過內容，MCP 仍要讀得到
    expect(await response.text()).toContain("illuminationFraction");
    expect(limiter.counts.get(IP)).toBe(5);

    await send(JSON.stringify(call));
    expect(limiter.counts.get(IP)).toBe(6);
    // 空的批次與不是 JSON 的內容仍算一次
    await send("[]");
    await send("{");
    expect(limiter.counts.get(IP)).toBe(8);
  });

  test("preflight_is_not_counted", async () => {
    const limiter = createLimiter(0);
    for (const path of ["/api/v1/moon", "/mcp"]) {
      const response = await handle(createRequest(path, IP, { method: "OPTIONS" }), limiter);
      expect(response.status, path).toBe(204);
    }
    expect(limiter.limit).not.toHaveBeenCalled();
  });

  test("only_agent_routes_are_limited", () => {
    // 限流掛在路由上，因此看哪些路由的 middleware 用到它就知道範圍
    const routes = import.meta.glob<string>("../../routes/**/*.{ts,tsx}", {
      query: "?raw",
      import: "default",
      eager: true,
    });
    const limited = Object.entries(routes)
      .filter(([, source]) => /export const middleware = \[\w+RateLimit\]/.test(source))
      .map(([path]) => path);
    expect(limited).toEqual(["../../routes/api.v1.$.ts", "../../routes/mcp.ts"]);
    expect(Object.keys(routes).length).toBeGreaterThan(20);
  });

  test("mcp_client_reports_rate_limit", async () => {
    for (const mode of ["auto", "legacy"] as const) {
      // 連線成功之後才超過上限
      let limiter = createLimiter(1000);
      const connect = async () => {
        const client = new Client(
          { name: "test", version: "1.0.0" },
          { versionNegotiation: { mode } },
        );
        await client.connect(
          new StreamableHTTPClientTransport(new URL("/mcp", ORIGIN), {
            fetch: (url, init) => {
              const request = createRequest(new URL(url).pathname, IP, init);
              // 官方用戶端連線後會嘗試以 GET 開啟事件串流
              return request.method === "GET"
                ? Promise.resolve(new Response(null, { status: 405 }))
                : handle(request, limiter);
            },
          }),
        );
        return client;
      };
      const client = await connect();
      expect((await client.callTool({ name: "get_moon" })).isError, mode).toBeFalsy();

      limiter = createLimiter(0);
      for (const attempt of [() => client.callTool({ name: "get_moon" }), connect]) {
        const error = await attempt().then(
          () => null,
          (reason: unknown) => reason,
        );
        expect(error, mode).toBeInstanceOf(SdkHttpError);
        expect((error as SdkHttpError).status, mode).toBe(429);
        // 訊息含伺服器的說明，代理才知道要等多久
        expect(String(error), mode).toMatch(/Try again in 60 seconds/);
      }
    }
  });
});

describe("流量限制的說明", () => {
  test("documents_state_rate_limit", async () => {
    const request = new Request(`${ORIGIN}/openapi.json`);
    const { info, paths } = await openApiLoader({ request }).json();
    expect(info.description).toMatch(/60 requests per minute per IP address/);
    for (const [path, { get }] of Object.entries<any>(paths)) {
      expect(get.responses[429].headers, path).toHaveProperty("Retry-After");
    }

    const llms = await llmsLoader({ request: new Request(`${ORIGIN}/llms.txt`) }).text();
    expect(llms).toMatch(/60 requests per minute per IP address.*429.*Retry-After/);

    for (const locale of ["zh-TW", "en"] as const) {
      expect(resources[locale].developers.usage.rateLimit, locale).toMatch(/60.*429.*Retry-After/s);
    }
  });

  test("rate_limit_binding_matches_documentation", () => {
    const readSource = (path: string) => {
      return readFileSync(new URL(`../../../../../${path}`, import.meta.url), "utf8");
    };
    const config = readSource("packages/infra/alchemy.run.ts");
    // 名稱不一致時會直接放行，看不出限流沒有作用
    expect(config).toContain('AGENT_RATE_LIMITER: Cloudflare.RateLimit("AGENT_RATE_LIMITER"');
    expect(readSource("apps/web/workers/app.ts")).toContain("env.AGENT_RATE_LIMITER");
    expect(config).toMatch(
      new RegExp(
        `simple: \\{ limit: ${RATE_LIMIT_REQUESTS}, period: ${RATE_LIMIT_PERIOD_SECONDS} \\}`,
      ),
    );
  });
});
