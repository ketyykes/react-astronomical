import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import z from "zod";

import { loadResource, metaSchema, type AgentResource } from "@/lib/agent/define-resource.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import resources from "@/locales";

const SERVER_VERSION = "1.0.0";
const SITE_NAME = resources.en.common.site.name;

const INSTRUCTIONS = `${SITE_NAME} computes astronomy data for observers in selected cities: tonight's sky, eclipses, meteor showers, the Moon, space station passes, rocket launches, deep space probes and Mars. All times are ISO 8601 in UTC; convert them to the city's timeZone before answering. When you use a result, cite meta.url, the web page showing the same data. Set lang to the user's language to get names and the cited page in it.`;

function createToolError(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

function registerTool(server: McpServer, resource: AgentResource, origin: string) {
  const { toolName, title, description, input, output } = resource;

  server.registerTool(
    toolName,
    {
      title,
      description,
      inputSchema: input,
      outputSchema: z.object({ data: output, meta: metaSchema }),
      annotations: { readOnlyHint: true },
    },
    async (args) => {
      let result: Awaited<ReturnType<typeof loadResource>>;
      try {
        result = await loadResource(resource, args, origin);
      } catch (error) {
        // SDK 會把例外訊息原樣傳給用戶端，因此在這裡攔下
        console.error(`Failed to run MCP tool ${toolName}`, error);
        return createToolError("Something went wrong while computing the data. Try again later.");
      }
      if (!result) {
        const sources = resource.sources.map(({ name }) => name).join(", ");
        return createToolError(
          `The external data source (${sources}) is temporarily unavailable. This does not mean there are no events; try again later.`,
        );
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
