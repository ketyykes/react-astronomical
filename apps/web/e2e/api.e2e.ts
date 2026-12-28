import { expect, test } from "@playwright/test";
import z from "zod";

import developers from "../src/locales/zh-TW/developers";

// 外部來源（發射與太空站軌道）來自 fixtures/launch-server.ts

/** 必填的參數補上範例值 */
function getExampleUrl(path: string) {
  return path === "/api/v1/birthday" ? `${path}?date=1995-08-17` : path;
}

test("every_documented_endpoint_responds", async ({ request, baseURL }) => {
  const response = await request.get("/openapi.json");
  expect(response.status()).toBe(200);

  const { servers, paths } = await response.json();
  expect(servers).toEqual([{ url: baseURL }]);
  // Playwright 載不進資源登錄表；說明頁的端點說明由單元測試保證與登錄表一致
  expect(Object.keys(paths)).toHaveLength(Object.keys(developers.endpoints.descriptions).length);

  for (const [path, { get }] of Object.entries<any>(paths)) {
    const result = await request.get(getExampleUrl(path));
    expect(result.status(), path).toBe(200);

    // 以文件中的 JSON Schema 驗證，確認文件與實際回應一致
    const schema = z.fromJSONSchema(get.responses["200"].content["application/json"].schema);
    const { error } = schema.safeParse(await result.json());
    expect(error?.issues ?? [], path).toEqual([]);
  }
});

test("unknown_api_paths_return_json_404", async ({ request }) => {
  for (const path of ["/api/v1", "/api/v1/", "/api/v1/unknown", "/api/v1/tonight/extra"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect((await response.json()).error.code, path).toBe("not_found");
  }
});

test("api_meta_url_opens_a_page", async ({ request, baseURL }) => {
  const { paths } = await (await request.get("/openapi.json")).json();

  // 引用的網址要帶著語系、城市與月份，並且打得開
  const queries = Object.keys(paths).flatMap((path) => {
    const url = getExampleUrl(path);
    const separator = url.includes("?") ? "&" : "?";
    return [`${url}${separator}lang=zh-TW`, `${url}${separator}lang=en`];
  });
  queries.push("/api/v1/tonight?city=tokyo&lang=en", "/api/v1/moon?month=2027-08&city=london");

  for (const query of queries) {
    const { meta } = await (await request.get(query)).json();
    expect(meta.url, query).toMatch(new RegExp(`^${baseURL}/`));

    const page = await request.get(meta.url, { maxRedirects: 0 });
    expect(page.status(), meta.url).toBe(200);
    expect(page.headers()["content-type"], meta.url).toContain("text/html");
  }
});
