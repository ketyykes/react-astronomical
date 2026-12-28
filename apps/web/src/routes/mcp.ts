import { mcpRateLimit } from "@/lib/agent/rate-limit.server";

export const middleware = [mcpRateLimit];

// 資料公開唯讀，也不使用 cookie，任何來源都可以連線，因此不限制 Origin。
// 規格要求檢查 Origin 是為了防止 DNS rebinding，對象是只開放給本機或內網的伺服器
const ALLOWED_ORIGIN = "*";

async function handleMcp({ request }: { request: Request }) {
  // MCP 套件較大，只在這個路由收到請求時載入
  const { mcpHandler } = await import("@/lib/agent/mcp.server");
  const response = await mcpHandler.fetch(request);
  response.headers.set("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  return response;
}

// React Router 將 GET、HEAD 與 OPTIONS 都交給 loader；GET 由 MCP 套件回應 405
export function loader({ request }: { request: Request }) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        // 萬用字元涵蓋各版協定的標頭，但不含 Authorization，需另外列出
        "Access-Control-Allow-Headers": "*, Authorization",
        "Access-Control-Max-Age": "86400",
      },
    });
  }
  return handleMcp({ request });
}

export const action = handleMcp;
