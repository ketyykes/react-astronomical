import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import z from "zod";

import {
  CALCULATION_FAILED_MESSAGE,
  DATA_SCOPE,
  getSourceUnavailableMessage,
  loadResource,
  metaSchema,
  omitFormatPattern,
  type AgentResource,
} from "@/lib/agent/define-resource.server";
import { RATE_LIMIT_DESCRIPTION } from "@/lib/agent/rate-limit.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import resources from "@/locales/all.server";

const SERVER_VERSION = "1.0.0";
const SITE_NAME = resources.en.common.site.name;

const INSTRUCTIONS = `${SITE_NAME} computes ${DATA_SCOPE}. Times in data are ISO 8601 in the selected city's local time (the selected place's for the aurora) with the UTC offset, so pass the user's city and state them as they are; only launch times known to the day or less stay in UTC. When you use a result, cite meta.url, the web page showing the same data. Set lang to the user's language to get names and the cited page in it. ${RATE_LIMIT_DESCRIPTION} Beyond that you get HTTP 429; wait for the number of seconds in Retry-After.`;

function createToolError(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

/** SDK 沒有 JSON Schema 轉換選項，因此在 schema 的轉換函式加上 override */
function createOutputSchema(output: z.ZodObject) {
  const { jsonSchema, ...standard } = z.object({ data: output, meta: metaSchema })["~standard"];
  return {
    "~standard": {
      ...standard,
      jsonSchema: {
        ...jsonSchema,
        output: (options: Parameters<typeof jsonSchema.output>[0]) =>
          jsonSchema.output({ ...options, libraryOptions: { override: omitFormatPattern } }),
      },
    },
  };
}

function registerTool(server: McpServer, resource: AgentResource, origin: string) {
  const { toolName, title, description, input, output } = resource;

  server.registerTool(
    toolName,
    {
      title,
      description,
      inputSchema: input,
      outputSchema: createOutputSchema(output),
      annotations: { readOnlyHint: true },
    },
    async (args) => {
      let result: Awaited<ReturnType<typeof loadResource>>;
      try {
        result = await loadResource(resource, args, origin);
      } catch (error) {
        // SDK 會把例外訊息原樣傳給用戶端，因此在這裡攔下
        console.error(`Failed to run MCP tool ${toolName}`, error);
        return createToolError(CALCULATION_FAILED_MESSAGE);
      }
      if (!result) {
        const sources = resource.sources.map(({ name }) => name).join(", ");
        return createToolError(`${getSourceUnavailableMessage(resource)} Source: ${sources}`);
      }
      return {
        content: [
          { type: "text", text: JSON.stringify(result) },
          { type: "text", text: `Cite this page: ${result.meta.url}` },
        ],
        structuredContent: result,
      };
    },
  );
}

/**
 * 每次請求都建立新的伺服器，不保留工作階段。
 * createMcpHandler 同時支援 2026-07-28 與 2025 年版協定，直接使用傳輸層則只支援後者
 */
export const mcpHandler = createMcpHandler(({ requestInfo }) => {
  const server = new McpServer(
    { name: SITE_NAME.toLowerCase(), title: SITE_NAME, version: SERVER_VERSION },
    // 工具清單固定，不會發出變更通知
    { capabilities: { tools: { listChanged: false } }, instructions: INSTRUCTIONS },
  );
  const { origin } = new URL(requestInfo!.url);
  for (const resource of AGENT_RESOURCES) {
    registerTool(server, resource, origin);
  }
  return server;
});
