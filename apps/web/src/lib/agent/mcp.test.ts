import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { moon } from "@/lib/agent/resources/moon.server";
import { action, loader } from "@/routes/mcp";

const URL = "https://example.com/mcp";

function callTool(name: string) {
  const request = new Request(URL, {
    method: "POST",
    headers: {
      Origin: "https://client.example",
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name } }),
  });
  return action({ request });
}

// 協定相容性由 e2e/mcp.e2e.ts 以官方用戶端測試；開發伺服器會自行處理 CORS，因此在這裡測試
describe("MCP 路由", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("mcp_allows_browser_clients", async () => {
    const preflight = await loader({ request: new Request(URL, { method: "OPTIONS" }) });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(preflight.headers.get("Access-Control-Allow-Methods")).toBe("POST, OPTIONS");
    expect(preflight.headers.get("Access-Control-Allow-Headers")).toBe("*, Authorization");

    const response = await callTool("get_moon");
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(await response.text()).toContain("Cite this page: https://example.com/moon");
  });

  test("mcp_missing_source_explains_next_step", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Too Many Requests", { status: 429 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});

    const body = await (await callTool("get_rocket_launches")).text();
    vi.unstubAllGlobals();
    expect(body).toContain('"isError":true');
    expect(body).toMatch(/Try again in \d+ minutes/);
    expect(body).toContain("https://ll.thespacedevs.com/2.3.0/launches/upcoming/");
  });

  test("mcp_hides_calculation_failure", async () => {
    const failure = new Error("secret detail");
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(moon, "load").mockImplementation(() => {
      throw failure;
    });

    const body = await (await callTool("get_moon")).text();
    expect(body).toContain('"isError":true');
    expect(body).not.toContain(failure.message);
    expect(logError).toHaveBeenCalledWith(expect.any(String), failure);
  });
});
