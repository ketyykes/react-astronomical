import { useEffect } from "react";

import type { ToolManager } from "@/lib/web-mcp";

async function registerWhenIdle(toolManager: ToolManager, signal: AbortSignal) {
  await new Promise<void>((resolve) => {
    // Safari 沒有 requestIdleCallback
    if ("requestIdleCallback" in window) {
      requestIdleCallback(() => resolve());
    } else {
      setTimeout(resolve);
    }
  });
  signal.throwIfAborted();
  const { registerWebMcpTools } = await import("@/lib/web-mcp");
  await registerWebMcpTools(toolManager, signal);
}

/** 瀏覽器支援 WebMCP 時註冊工具；不支援時不下載任何東西 */
export function WebMcp() {
  useEffect(() => {
    const { toolManager } = window;
    if (!toolManager) {
      return;
    }
    const controller = new AbortController();
    const registration = registerWhenIdle(toolManager, controller.signal);
    // 規格仍在變動，失敗時不影響頁面
    registration.catch((error) => console.debug("Failed to register WebMCP tools", error));
    try {
      // 讓代理程式等註冊完成再讀取工具清單
      toolManager.waitForToolsUntil(registration);
    } catch (error) {
      console.debug("Failed to defer WebMCP tool discovery", error);
    }
    return () => controller.abort();
  }, []);

  return null;
}
