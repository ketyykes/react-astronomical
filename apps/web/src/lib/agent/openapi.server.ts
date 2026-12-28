import z from "zod";

import {
  CALCULATION_FAILED_MESSAGE,
  DATA_SCOPE,
  metaSchema,
  omitFormatPattern,
  SOURCE_UNAVAILABLE_MESSAGE,
  type AgentResource,
} from "@/lib/agent/define-resource.server";
import { RATE_LIMIT_DESCRIPTION } from "@/lib/agent/rate-limit.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import resources from "@/locales/all.server";

// OpenAPI 3.1 的 schema 即 JSON Schema 2020-12，與 z.toJSONSchema 的預設版本相同
const OPENAPI_VERSION = "3.1.1";
const API_VERSION = "1.0.0";

function createResponse(description: string, output: z.ZodObject) {
  const { $schema: _, ...schema } = z.toJSONSchema(output, { override: omitFormatPattern });
  return { description, content: { "application/json": { schema } } };
}

function createErrorResponse(description: string, code: string, details: z.ZodType) {
  return createResponse(
    description,
    z.object({ error: z.object({ code: z.literal(code), message: z.string(), details }) }),
  );
}

const RETRY_AFTER = {
  "Retry-After": { description: "Seconds to wait before retrying", schema: { type: "integer" } },
};

// 每個端點相同的錯誤回應，結構需與 /api/v1/* 回傳的錯誤一致
const createErrorResponses = () => ({
  400: createErrorResponse(
    "Invalid parameters. The message lists the accepted values.",
    "invalid_parameters",
    z.array(z.object({ parameter: z.string(), message: z.string() })),
  ),
  429: {
    ...createErrorResponse(
      `Too many requests. ${RATE_LIMIT_DESCRIPTION}`,
      "rate_limited",
      z.null(),
    ),
    headers: RETRY_AFTER,
  },
  500: createErrorResponse(CALCULATION_FAILED_MESSAGE, "internal_error", z.null()),
  503: {
    ...createErrorResponse(
      `${SOURCE_UNAVAILABLE_MESSAGE} Only endpoints that depend on an external source return this.`,
      "source_unavailable",
      metaSchema.shape.sources,
    ),
    headers: RETRY_AFTER,
  },
});

function createParameters(input: z.ZodObject) {
  const { properties = {}, required = [] } = z.toJSONSchema(input, { io: "input" });

  return Object.entries(properties).map(([name, property]) => {
    const { description, ...schema } = property as z.core.JSONSchema.BaseSchema;
    return { name, in: "query", required: required.includes(name), description, schema };
  });
}

function createOperation(
  { toolName, title, description, input, output }: AgentResource,
  errorResponses: ReturnType<typeof createErrorResponses>,
) {
  return {
    operationId: toolName,
    summary: title,
    description,
    parameters: createParameters(input),
    responses: {
      200: createResponse(
        "The requested data, with the web page and sources to cite.",
        z.object({ data: output, meta: metaSchema }),
      ),
      ...errorResponses,
    },
  };
}

function createPaths() {
  const errorResponses = createErrorResponses();
  return Object.fromEntries(
    AGENT_RESOURCES.map((resource) => [
      `/api/v1/${resource.slug}`,
      { get: createOperation(resource, errorResponses) },
    ]),
  );
}

// 內容固定，第一次請求時計算一次，不拖慢 Worker 啟動
let paths: ReturnType<typeof createPaths> | null = null;

/** 由資源登錄表產生 OpenAPI 文件；origin 為請求的網域 */
export function createOpenApiDocument(origin: string) {
  paths ??= createPaths();
  return {
    openapi: OPENAPI_VERSION,
    info: {
      title: `${resources.en.common.site.name} API`,
      description: `Read-only ${DATA_SCOPE}. No key is required. Times in data are ISO 8601 in the selected city's local time (the selected place's for the aurora) with the UTC offset, except launch times known only to the day or less, which stay in UTC (+00:00). ${RATE_LIMIT_DESCRIPTION} Beyond that you get 429 with Retry-After.`,
      version: API_VERSION,
    },
    servers: [{ url: origin }],
    paths,
  };
}
