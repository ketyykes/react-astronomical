import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { expect, test } from "@playwright/test";

import { AURORA_PLACES } from "../src/lib/aurora/places";
import { CITIES } from "../src/lib/cities";
import { STARGAZING_SPOTS } from "../src/lib/stargazing-spots/spots";
import { SUN_SPOTS } from "../src/lib/sun-spots/sun-spots";
import { NO_SOURCES_WEB_URL, WEB_URL } from "./fixtures/servers";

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

/** 以官方用戶端連線；auto 會使用 2026-07-28 版協定，legacy 則是多數現有用戶端使用的 2025 年版 */
async function connect(origin = WEB_URL, mode: "auto" | "legacy" = "auto") {
  const client = new Client({ name: "e2e", version: "1.0.0" }, { versionNegotiation: { mode } });
  await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", origin)));
  return client;
}

function getText({ content }: Awaited<ReturnType<Client["callTool"]>>) {
  return content.map((block) => (block.type === "text" ? block.text : "")).join("\n");
}

test("mcp_lists_read_only_tools", async () => {
  for (const [mode, era] of [
    ["auto", "modern"],
    ["legacy", "legacy"],
  ] as const) {
    const client = await connect(WEB_URL, mode);
    expect(client.getProtocolEra()).toBe(era);
    expect(client.getInstructions(), mode).toContain("meta.url");
    // 時刻已是當地時間，不可再要求代理換算
    expect(client.getInstructions(), mode).toContain("local time");
    expect(client.getInstructions(), mode).not.toMatch(/convert/i);

    const { tools } = await client.listTools();
    expect(tools.map(({ name }) => name).sort(), mode).toEqual(TOOL_NAMES);
    for (const { name, title, description, inputSchema, outputSchema, annotations } of tools) {
      expect(title, name).toBeTruthy();
      expect(description, name).toBeTruthy();
      expect(annotations?.readOnlyHint, name).toBe(true);
      // 除了生日的日期，參數都有預設值或可省略，並列出可用的城市或地點
      expect(inputSchema.required ?? [], name).toEqual(name === "get_birthday_sky" ? ["date"] : []);
      if (name === "get_aurora_forecast") {
        expect(inputSchema.properties?.place, name).toMatchObject({
          enum: AURORA_PLACES.map(({ id }) => id),
          default: "yellowknife",
        });
      } else if (name === "get_street_sunsets") {
        // 只有台灣的街道，沒有地點參數
        expect(inputSchema.properties, name).not.toHaveProperty("city");
      } else if (name === "get_sun_spots") {
        // 省略時列出全部，沒有預設值
        expect(inputSchema.properties?.spot, name).toMatchObject({
          enum: SUN_SPOTS.map(({ id }) => id),
        });
      } else if (name === "get_stargazing_spots") {
        expect(inputSchema.properties?.spot, name).toMatchObject({
          enum: STARGAZING_SPOTS.map(({ id }) => id),
        });
      } else {
        expect(inputSchema.properties?.city, name).toMatchObject({
          enum: CITIES.map(({ id }) => id),
          default: "taipei",
        });
      }
      expect(outputSchema?.required, name).toEqual(["data", "meta"]);
    }
    // 已有 format 的欄位不附正規表示式，避免工具清單佔用代理程式的上下文
    expect(JSON.stringify(tools), mode).toContain('"format":"date-time"');
    expect(JSON.stringify(tools), mode).not.toMatch(/"format":"[^"]+","pattern"/);
    await client.close();
  }
});

test("mcp_tool_returns_citation", async () => {
  for (const mode of ["auto", "legacy"] as const) {
    const client = await connect(WEB_URL, mode);

    const taipei = await client.callTool({
      name: "get_tonight_sky",
      arguments: { city: "taipei" },
    });
    expect(taipei.isError, mode).toBeFalsy();
    expect(taipei.structuredContent, mode).toMatchObject({
      data: { city: { id: "taipei", timeZone: "Asia/Taipei" } },
      meta: { url: `${WEB_URL}/` },
    });
    expect(getText(taipei)).toContain(JSON.stringify(taipei.structuredContent));

    // 引用的網頁與所選的語言、城市一致
    const tokyo = await client.callTool({
      name: "get_tonight_sky",
      arguments: { city: "tokyo", lang: "en" },
    });
    expect(getText(tokyo), mode).toContain(`Cite this page: ${WEB_URL}/en?city=tokyo`);
    await client.close();
  }
});

test("mcp_tools_match_output_schemas", async () => {
  const client = await connect();
  // 列出工具後，用戶端會以 outputSchema 驗證每次的結構化內容
  await client.listTools();

  for (const name of TOOL_NAMES) {
    const input = name === "get_birthday_sky" ? { date: "1995-08-17" } : {};
    const result = await client.callTool({ name, arguments: input });
    expect(result.isError, name).toBeFalsy();
    expect(result.structuredContent, name).toHaveProperty("meta.url");
  }
  await client.close();
});

test("mcp_tool_reports_invalid_city", async () => {
  const client = await connect();
  const result = await client.callTool({
    name: "get_tonight_sky",
    arguments: { city: "atlantis" },
  });

  expect(result.isError).toBe(true);
  for (const { id } of CITIES) {
    expect(getText(result)).toContain(id);
  }
  await client.close();
});

test("mcp_tool_reports_missing_source", async () => {
  const client = await connect(NO_SOURCES_WEB_URL);

  for (const name of ["get_rocket_launches", "get_iss_passes", "get_aurora_forecast"]) {
    const result = await client.callTool({ name });
    expect(result.isError, name).toBe(true);
    expect(result.structuredContent, name).toBeUndefined();
    expect(getText(result), name).toContain("does not mean there are no events");
  }
  await client.close();
});

test("mcp_is_stateless", async ({ request }) => {
  for (const method of ["GET", "DELETE"]) {
    const response = await request.fetch("/mcp", {
      method,
      headers: { Accept: "text/event-stream" },
    });
    expect(response.status(), method).toBe(405);
  }
});
