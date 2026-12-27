import z from "zod";

import { metaSchema, type AgentResource } from "@/lib/agent/define-resource.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import resources from "@/locales";

// OpenAPI 3.1 的 schema 即 JSON Schema 2020-12，與 z.toJSONSchema 的預設版本相同
const OPENAPI_VERSION = "3.1.1";
const API_VERSION = "1.0.0";

function createResponse(description: string, output: z.ZodObject) {
  const { $schema: _, ...schema } = z.toJSONSchema(output);
  return { description, content: { "application/json": { schema } } };
}

function createErrorResponse(description: string, code: string, details: z.ZodType) {
  return createResponse(
    description,
    z.object({ error: z.object({ code: z.literal(code), message: z.string(), details }) }),
  );
}

// 每個端點相同的錯誤回應，結構需與 /api/v1/$resource 回傳的錯誤一致
const ERROR_RESPONSES = {
  400: createErrorResponse(
    "Invalid parameters. The message lists the accepted values.",
    "invalid_parameters",
    z.array(z.object({ parameter: z.string(), message: z.string() })),
  ),
  503: createErrorResponse(
    "The external data source is temporarily unavailable, which does not mean there are no events. Only endpoints that depend on an external source return this.",
    "source_unavailable",
    metaSchema.shape.sources,
  ),
};

function createParameters(input: z.ZodObject) {
  const { properties = {}, required = [] } = z.toJSONSchema(input, { io: "input" });

  return Object.entries(properties).map(([name, property]) => {
    const { description, ...schema } = property as z.core.JSONSchema.BaseSchema;
    return { name, in: "query", required: required.includes(name), description, schema };
  });
}

function createOperation({ toolName, title, description, input, output }: AgentResource) {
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
      ...ERROR_RESPONSES,
    },
  };
}

/** 由資源登錄表產生 OpenAPI 文件；origin 為請求的網域 */
export function createOpenApiDocument(origin: string) {
  return {
    openapi: OPENAPI_VERSION,
    info: {
      title: `${resources.en.common.site.name} API`,
      description:
        "Read-only astronomy data for observers in selected cities: tonight's sky, eclipses, meteor showers, the Moon, space station passes, rocket launches, deep space probes and Mars. No key is required. All times are ISO 8601 in UTC.",
      version: API_VERSION,
    },
    servers: [{ url: origin }],
    paths: Object.fromEntries(
      AGENT_RESOURCES.map((resource) => [
        `/api/v1/${resource.slug}`,
        { get: createOperation(resource) },
      ]),
    ),
  };
}
