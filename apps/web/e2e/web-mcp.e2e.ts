import { expect, test, type Page } from "@playwright/test";

import { AURORA_PLACES } from "../src/lib/aurora/places";
import { CITIES } from "../src/lib/cities";
import { STARGAZING_SPOTS } from "../src/lib/stargazing-spots/spots";
import { SUN_SPOTS } from "../src/lib/sun-spots/sun-spots";
import { WEB_URL } from "./fixtures/servers";

const TOOL_NAMES = [
  "get_asteroid_approaches",
  "get_aurora_forecast",
  "get_birthday_sky",
  "get_constellations",
  "get_deep_space_probes",
  "get_eclipses",
  "get_exoplanets",
  "get_full_moons",
  "get_iss_passes",
  "get_landing_sites",
  "get_mars",
  "get_meteor_showers",
  "get_milky_way",
  "get_moon",
  "get_planets",
  "get_rocket_launches",
  "get_sky_at",
  "get_sky_events",
  "get_solar_system",
  "get_space_history",
  "get_stargazing_forecast",
  "get_stargazing_spots",
  "get_street_sunsets",
  "get_sun_spots",
  "get_sun_times",
  "get_tonight_sky",
];

interface LocationParameter {
  parameter: string;
  ids: string[];
  default?: string;
}

const CITY: LocationParameter = {
  parameter: "city",
  ids: CITIES.map(({ id }) => id),
  default: "taipei",
};
// 不以城市選擇地點的工具；看日出日落的地點省略時列出全部，沒有預設值
const LOCATIONS: Record<string, LocationParameter | null> = {
  get_aurora_forecast: {
    parameter: "place",
    ids: AURORA_PLACES.map(({ id }) => id),
    default: "yellowknife",
  },
  get_sun_spots: { parameter: "spot", ids: SUN_SPOTS.map(({ id }) => id) },
  get_stargazing_spots: { parameter: "spot", ids: STARGAZING_SPOTS.map(({ id }) => id) },
  // 只有台灣的街道，沒有地點參數
  get_street_sunsets: null,
};

/** 記錄 WebMCP 才需要的下載：工具描述與註冊模組 */
function trackDownloads(page: Page) {
  const downloads = { openApi: 0, module: 0 };
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname === "/openapi.json") {
      downloads.openApi += 1;
    } else if (pathname.endsWith("/lib/web-mcp.ts")) {
      downloads.module += 1;
    }
  });
  return downloads;
}

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  return errors;
}

/** 依規格模擬 window.toolManager：名稱不可重複，signal 中止時解除註冊；earlier 為 Chrome 目前的 document.modelContext */
async function installToolManager(page: Page, version: "latest" | "earlier" = "latest") {
  await page.addInitScript((installedVersion) => {
    const tools = new Map<string, any>();
    const fake = { tools, registrations: 0, ready: null as Promise<unknown> | null };
    const toolManager = {
      async registerTool(tool: any, { signal }: { signal?: AbortSignal } = {}) {
        signal?.throwIfAborted();
        if (tools.has(tool.name)) {
          throw new DOMException("Duplicate tool name", "InvalidStateError");
        }
        tools.set(tool.name, tool);
        fake.registrations += 1;
        signal?.addEventListener("abort", () => tools.delete(tool.name));
      },
      waitForToolsUntil(promise: Promise<unknown>) {
        fake.ready = promise;
      },
    };
    Object.assign(window, { fakeWebMcp: fake });
    if (installedVersion === "earlier") {
      // 較早的介面不一定有 waitForToolsUntil
      const { registerTool } = toolManager;
      Object.defineProperty(document, "modelContext", { value: { registerTool } });
    } else {
      Object.defineProperty(window, "toolManager", { value: toolManager });
    }
  }, version);
}

function getRegisteredNames(page: Page) {
  return page.evaluate(() => [...(window as any).fakeWebMcp.tools.keys()].sort());
}

/** 與瀏覽器相同，輸入與結果都經過 JSON 轉換，失敗時只取得錯誤訊息 */
function executeTool(page: Page, name: string, input: Record<string, unknown>) {
  return page.evaluate(
    async ([toolName, toolInput]) => {
      const tool = (window as any).fakeWebMcp.tools.get(toolName);
      try {
        const { signal } = new AbortController();
        return { result: JSON.parse(JSON.stringify(await tool.execute(toolInput, { signal }))) };
      } catch (error) {
        return { error: (error as Error).message };
      }
    },
    [name, input] as const,
  );
}

/** 在前端換頁；標記還在代表沒有整頁重新載入，也就是 hydration 已完成 */
async function navigateToMoon(page: Page) {
  await page.evaluate(() => Object.assign(window, { isSameDocument: true }));
  await page
    .getByRole("navigation", { name: "所有頁面" })
    .getByRole("link", { name: "月相" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("今晚的月亮");
  expect(await page.evaluate(() => (window as any).isSameDocument)).toBe(true);
}

test.beforeEach(async ({ page }) => {
  // 模擬未登入狀態，不需要啟動後端
  await page.route("**/api/auth/get-session", (route) =>
    route.fulfill({
      json: null,
      headers: {
        "access-control-allow-origin": route.request().headers().origin ?? "*",
        "access-control-allow-credentials": "true",
      },
    }),
  );
});

test("webmcp_registers_tools_when_supported", async ({ page }) => {
  const downloads = trackDownloads(page);
  const errors = trackErrors(page);
  await installToolManager(page);
  await page.goto("/");

  await expect.poll(() => getRegisteredNames(page)).toEqual(TOOL_NAMES);
  expect(downloads).toEqual({ openApi: 1, module: 1 });

  const tools = await page.evaluate(async () => {
    const { ready, tools: registered } = (window as any).fakeWebMcp;
    // 代理程式會等到這個 promise 完成才讀取工具清單
    await ready;
    return ready && [...registered.values()].map((tool) => JSON.parse(JSON.stringify(tool)));
  });
  for (const { name, naturalLanguageProperties } of tools) {
    const { title, description, inputSchema, outputSchema, annotations } =
      naturalLanguageProperties;
    expect(title, name).toBeTruthy();
    expect(description, name).toBeTruthy();
    expect(annotations, name).toEqual({ effectHint: "none", readOnlyHint: true });
    const location = name in LOCATIONS ? LOCATIONS[name] : CITY;
    if (location) {
      const { parameter, ids, ...defaults } = location;
      expect(inputSchema.properties[parameter], name).toMatchObject({
        type: "string",
        description: expect.stringMatching(/./),
        enum: ids,
        ...defaults,
      });
    } else {
      expect(inputSchema.properties, name).not.toHaveProperty("city");
    }
    expect(inputSchema, name).toMatchObject({
      type: "object",
      required: name === "get_birthday_sky" ? ["date"] : [],
      additionalProperties: false,
    });
    expect(outputSchema.required, name).toEqual(["data", "meta"]);
  }

  const tokyo = await executeTool(page, "get_tonight_sky", { city: "tokyo", lang: "en" });
  expect(tokyo.result).toMatchObject({
    data: { city: { id: "tokyo", timeZone: "Asia/Tokyo" } },
    meta: { url: `${WEB_URL}/en?city=tokyo` },
  });
  // 沒有參數時由 API 套用預設值；數字參數也能通過 API 的檢查
  expect((await executeTool(page, "get_tonight_sky", {})).result.data.city.id).toBe("taipei");
  expect((await executeTool(page, "get_sky_events", { limit: 2 })).result).toHaveProperty("data");
  expect(errors).toEqual([]);

  const invalid = await executeTool(page, "get_tonight_sky", { city: "atlantis" });
  expect(invalid.result).toBeUndefined();
  for (const { id } of CITIES) {
    expect(invalid.error).toContain(id);
  }

  // 換頁不重複註冊
  await navigateToMoon(page);
  expect(await getRegisteredNames(page)).toEqual(TOOL_NAMES);
  expect(await page.evaluate(() => (window as any).fakeWebMcp.registrations)).toBe(
    TOOL_NAMES.length,
  );
});

test("webmcp_supports_earlier_interface", async ({ page }) => {
  const errors = trackErrors(page);
  await installToolManager(page, "earlier");
  await page.goto("/");
  await expect.poll(() => getRegisteredNames(page)).toEqual(TOOL_NAMES);

  // 較早的介面只讀取頂層欄位，內容需與新版欄位相同
  const tools = await page.evaluate(() =>
    [...(window as any).fakeWebMcp.tools.values()].map((tool) => JSON.parse(JSON.stringify(tool))),
  );
  for (const { name, naturalLanguageProperties, ...fields } of tools) {
    expect(fields.description, name).toBeTruthy();
    expect(fields, name).toEqual({
      ...naturalLanguageProperties,
      annotations: { effectHint: "none", readOnlyHint: true },
    });
  }

  const tokyo = await executeTool(page, "get_tonight_sky", { city: "tokyo" });
  expect(tokyo.result.data.city.id).toBe("tokyo");
  expect(errors).toEqual([]);
});

test("webmcp_is_silent_when_unsupported", async ({ page }) => {
  const downloads = trackDownloads(page);
  const errors = trackErrors(page);
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => "toolManager" in window || "modelContext" in document)).toBe(
    false,
  );

  // 換頁後再等一次閒置，確認沒有延後的下載
  await navigateToMoon(page);
  await page.evaluate(() => new Promise((resolve) => requestIdleCallback(resolve)));
  await page.waitForLoadState("networkidle");

  expect(downloads).toEqual({ openApi: 0, module: 0 });
  expect(errors).toEqual([]);
});

test("webmcp_failure_does_not_affect_page", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await installToolManager(page);
  await page.route("**/openapi.json", (route) => route.fulfill({ status: 500, body: "" }));
  const response = page.waitForResponse("**/openapi.json");
  await page.goto("/");
  await response;

  await navigateToMoon(page);
  expect(await getRegisteredNames(page)).toEqual([]);
  expect(pageErrors).toEqual([]);
});
