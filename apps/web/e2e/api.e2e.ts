import { expect, test } from "@playwright/test";
import z from "zod";

// 外部來源（發射與太空站軌道）來自 fixtures/launch-server.ts

test("every_documented_endpoint_responds", async ({ request, baseURL }) => {
  const response = await request.get("/openapi.json");
  expect(response.status()).toBe(200);

  const { servers, paths } = await response.json();
  expect(servers).toEqual([{ url: baseURL }]);
  expect(Object.keys(paths)).toHaveLength(9);

  for (const [path, { get }] of Object.entries<any>(paths)) {
    const result = await request.get(path);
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
