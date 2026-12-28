import { expect, test } from "@playwright/test";
import z from "zod";

import developers from "../src/locales/zh-TW/developers";

// 外部來源（發射、太空站軌道與極光）來自 fixtures/source-server.ts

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

test("constellation_resource_matches_page", async ({ request, baseURL }) => {
  const response = await request.get("/api/v1/constellations?id=ori&city=taipei");
  expect(response.status()).toBe(200);
  const { data, meta } = await response.json();
  expect(data.constellations).toHaveLength(1);
  const [orion] = data.constellations;
  expect(orion).toMatchObject({
    id: "ori",
    name: "獵戶座",
    latinName: "Orion",
    visibility: "visible",
    bestMonths: [1, 2],
    direction: "south",
  });
  expect(meta.url).toBe(`${baseURL}/constellations/ori`);

  // 數值與頁面一致
  const page = (await (await request.get("/constellations/ori")).text()).replace(
    /<script.*?<\/script>|<!--.*?-->|<[^>]+>/gs,
    "",
  );
  expect(page).toContain(`往南方看，仰角約 ${Math.round(orion.maxAltitudeDegrees)} 度。`);
  for (const star of orion.stars) {
    expect(page).toContain(star.name);
  }
  for (const neighbor of orion.neighbors) {
    expect(page).toContain(neighbor.name);
  }
  // 附近的星座與頁面上的清單相同；長蛇座的圖上標了二十幾個，頁面只列最主要的
  const hydra = await (await request.get("/api/v1/constellations?id=hya")).json();
  const hydraPage = await (await request.get("/constellations/hya")).text();
  const [, neighborList] = /附近的星座<\/h3>.*?<dl[^>]*>(.*?)<\/dl>/s.exec(hydraPage)!;
  const listed = [...neighborList.matchAll(/href="\/constellations\/([a-z]{3})"/g)].map(
    ([, id]) => id,
  );
  expect(listed.length).toBeGreaterThan(0);
  expect(hydra.data.constellations[0].neighbors.map(({ id }: { id: string }) => id).sort()).toEqual(
    listed.sort(),
  );
  if (orion.tonight) {
    const time = new Date(orion.tonight.bestTime).toLocaleTimeString("zh-TW", {
      timeZone: data.city.timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    expect(page).toMatch(new RegExp(`今晚（[^）]+）[^。]*${time}`));
  } else {
    expect(page).toMatch(/看不到獵戶座/);
  }

  // 只看得到一部分時，時刻屬於看得到的那顆星
  const carina = await (await request.get("/api/v1/constellations?id=car&lang=en")).json();
  expect(carina.data.constellations[0]).toMatchObject({
    visibility: "partial",
    visibleStars: ["Canopus"],
  });

  // 清單只有摘要
  const list = await (await request.get("/api/v1/constellations?lang=en")).json();
  expect(list.data.constellations).toHaveLength(88);
  expect(list.data.constellations[0]).not.toHaveProperty("stars");
  expect(JSON.stringify(list).length).toBeLessThan(30_000);
  expect(list.meta.url).toBe(`${baseURL}/en/constellations`);

  const unknown = await request.get("/api/v1/constellations?id=xyz");
  expect(unknown.status()).toBe(400);
  expect((await unknown.json()).error.details[0].parameter).toBe("id");
});
