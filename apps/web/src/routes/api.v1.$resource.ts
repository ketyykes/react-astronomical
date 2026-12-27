import { loadResource } from "@/lib/agent/define-resource.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";

const ALLOWED_METHODS = "GET, HEAD, OPTIONS";
const CORS_HEADERS = { "Access-Control-Allow-Origin": "*" };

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

// React Router 將 GET、HEAD 與 OPTIONS 都交給 loader，HEAD 回應的內容由它移除
export async function loader({
  request,
  params,
}: {
  request: Request;
  params: { resource: string };
}) {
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

  const resource = AGENT_RESOURCES.find(({ slug }) => slug === params.resource);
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
    const issues = input.error.issues.map(({ path, message }) => ({
      parameter: path.join("."),
      message,
    }));
    return createError(
      400,
      "invalid_parameters",
      issues.map(({ parameter, message }) => `${parameter}: ${message}`).join("; "),
      issues,
    );
  }

  const result = await loadResource(resource, input.data, origin);
  if (!result) {
    return createError(
      503,
      "source_unavailable",
      "The external data source is temporarily unavailable. This does not mean there are no events; try again later.",
      resource.sources,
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
