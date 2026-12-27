import type { createOpenApiDocument } from "@/lib/agent/openapi.server";

// 只宣告用到的部分，規格仍在變動：https://webmachinelearning.github.io/webmcp/
export interface ToolManager {
  registerTool(
    tool: {
      name: string;
      naturalLanguageProperties: {
        title: string;
        description: string;
        inputSchema: object;
        outputSchema: object;
        annotations: { effectHint: "none" };
      };
      execute(input: Record<string, unknown>, options: { signal: AbortSignal }): Promise<unknown>;
    },
    options: { signal: AbortSignal },
  ): Promise<void>;
  waitForToolsUntil(promise: Promise<unknown>): void;
}

declare global {
  interface Window {
    toolManager?: ToolManager;
  }
}

type OpenApiDocument = ReturnType<typeof createOpenApiDocument>;
type Operation = OpenApiDocument["paths"][string]["get"];

function createInputSchema(parameters: Operation["parameters"]) {
  return {
    type: "object",
    properties: Object.fromEntries(
      parameters.map(({ name, description, schema }) => [name, { ...schema, description }]),
    ),
    required: parameters.filter(({ required }) => required).map(({ name }) => name),
    additionalProperties: false,
  };
}

/** 呼叫公開 API；失敗時以 API 的錯誤訊息拋出，代理程式才能自行修正參數 */
async function callApi(path: string, input: Record<string, unknown>, signal: AbortSignal) {
  const search = new URLSearchParams(
    Object.entries(input).map(([name, value]) => [name, String(value)]),
  );
  const response = await fetch(`${path}?${search}`, { signal });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? `The request failed with status ${response.status}.`);
  }
  return response.json();
}

/** 依 OpenAPI 文件註冊與 MCP 伺服器相同的工具；signal 中止時解除註冊 */
export async function registerWebMcpTools(toolManager: ToolManager, signal: AbortSignal) {
  const response = await fetch("/openapi.json", { signal });
  if (!response.ok) {
    throw new Error(`Failed to load /openapi.json: ${response.status}`);
  }
  const { paths }: OpenApiDocument = await response.json();

  await Promise.all(
    Object.entries(paths).map(([path, { get }]) =>
      toolManager.registerTool(
        {
          name: get.operationId,
          naturalLanguageProperties: {
            title: get.summary,
            description: get.description,
            inputSchema: createInputSchema(get.parameters),
            outputSchema: get.responses[200].content["application/json"].schema,
            // 只讀取資料，等同 MCP 的 readOnlyHint
            annotations: { effectHint: "none" },
          },
          execute: (input, options) => callApi(path, input, options.signal),
        },
        { signal },
      ),
    ),
  );
}
