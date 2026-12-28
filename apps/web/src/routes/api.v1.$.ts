import type z from "zod";

import {
  CALCULATION_FAILED_MESSAGE,
  getSourceUnavailableMessage,
  loadResource,
  SOURCE_RETRY_SECONDS,
  type AgentResource,
} from "@/lib/agent/define-resource.server";
import { apiRateLimit } from "@/lib/agent/rate-limit.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";

export const middleware = [apiRateLimit];

const ALLOWED_METHODS = "GET, HEAD, OPTIONS";
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  // 不在瀏覽器預設可讀的標頭內
  "Access-Control-Expose-Headers": "Retry-After",
};

function createError(
  status: number,
  code: string,
  message: string,
  details: unknown,
  headers?: Record<string, string>,
) {
  return Response.json(
    { error: { code, message, details } },
    { status, headers: { ...CORS_HEADERS, "Cache-Control": "no-store", ...headers } },
  );
}

/** 參數錯誤逐項列出；不認得的參數附上可用名稱，呼叫者才能自行修正 */
function getParameterIssues({ issues }: z.ZodError, { input }: AgentResource) {
  const available = Object.keys(input.shape).join(", ");

  return issues.flatMap((issue) => {
    if (issue.code === "unrecognized_keys") {
      return issue.keys.map((parameter) => ({
        parameter,
        message: `Unknown parameter. Available parameters: ${available}`,
      }));
    }
    return { parameter: issue.path.join("."), message: issue.message };
  });
}

// 以 splat 比對，/api/v1 本身與多段路徑才會回傳 JSON 的 404，而不是網頁。
// React Router 將 GET、HEAD 與 OPTIONS 都交給 loader，HEAD 回應的內容由它移除
export async function loader({ request, params }: { request: Request; params: { "*": string } }) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        ...CORS_HEADERS,
        "Access-Control-Allow-Methods": ALLOWED_METHODS,
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  const path = params["*"]?.replace(/\/$/, "");
  const resource = AGENT_RESOURCES.find(({ slug }) => slug === path);
  if (!resource) {
    const available = AGENT_RESOURCES.map(({ slug }) => slug);
    return createError(
      404,
      "not_found",
      `Unknown endpoint. Available endpoints: ${available.join(", ")}`,
      available,
    );
  }

  const { origin, searchParams } = new URL(request.url);
  const input = resource.input.safeParse(Object.fromEntries(searchParams));
  if (!input.success) {
    const issues = getParameterIssues(input.error, resource);
    return createError(
      400,
      "invalid_parameters",
      issues.map(({ parameter, message }) => `${parameter}: ${message}`).join("; "),
      issues,
    );
  }

  let result: Awaited<ReturnType<typeof loadResource>>;
  try {
    result = await loadResource(resource, input.data, origin);
  } catch (error) {
    console.error(`Failed to load API resource ${resource.slug}`, error);
    return createError(500, "internal_error", CALCULATION_FAILED_MESSAGE, null);
  }
  if (!result) {
    return createError(
      503,
      "source_unavailable",
      getSourceUnavailableMessage(resource),
      resource.sources,
      { "Retry-After": String(SOURCE_RETRY_SECONDS) },
    );
  }
  return Response.json(result, {
    headers: { ...CORS_HEADERS, "Cache-Control": "public, max-age=300" },
  });
}

/** 資料唯讀，POST、PUT、PATCH 與 DELETE 一律拒絕 */
export function action() {
  return createError(
    405,
    "method_not_allowed",
    `This API is read-only. Allowed methods: ${ALLOWED_METHODS}`,
    null,
    { Allow: ALLOWED_METHODS },
  );
}
