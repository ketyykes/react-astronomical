import { expect, test } from "vite-plus/test";

import { AURORA_PLACES } from "@/lib/aurora/places";
import { CITIES } from "@/lib/cities";
import { STARGAZING_SPOTS } from "@/lib/stargazing-spots/spots";
import { SUN_SPOTS } from "@/lib/sun-spots/sun-spots";
import { loader } from "@/routes/openapi[.]json";

const ORIGIN = "https://example.com";

const ENDPOINTS = {
  tonight: "get_tonight_sky",
  sky: "get_sky_at",
  events: "get_sky_events",
  eclipses: "get_eclipses",
  "meteor-showers": "get_meteor_showers",
  moon: "get_moon",
  "full-moons": "get_full_moons",
  sun: "get_sun_times",
  "sun-spots": "get_sun_spots",
  "street-sunsets": "get_street_sunsets",
  planets: "get_planets",
  "solar-system": "get_solar_system",
  asteroids: "get_asteroid_approaches",
  exoplanets: "get_exoplanets",
  aurora: "get_aurora_forecast",
  iss: "get_iss_passes",
  launches: "get_rocket_launches",
  probes: "get_deep_space_probes",
  mars: "get_mars",
  "landing-sites": "get_landing_sites",
  history: "get_space_history",
  birthday: "get_birthday_sky",
  constellations: "get_constellations",
  "milky-way": "get_milky_way",
  stargazing: "get_stargazing_forecast",
  "stargazing-spots": "get_stargazing_spots",
};

interface LocationParameter {
  name: string;
  ids: string[];
  default?: string;
}

const CITY: LocationParameter = {
  name: "city",
  ids: CITIES.map(({ id }) => id),
  default: "taipei",
};
// 不以城市選擇地點的資源；看日出日落的地點省略時列出全部，沒有預設值；懸日的街道一律全部列出，沒有地點參數
const LOCATIONS: Record<string, LocationParameter | null> = {
  aurora: { name: "place", ids: AURORA_PLACES.map(({ id }) => id), default: "yellowknife" },
  "sun-spots": { name: "spot", ids: SUN_SPOTS.map(({ id }) => id) },
  "stargazing-spots": { name: "spot", ids: STARGAZING_SPOTS.map(({ id }) => id) },
  "street-sunsets": null,
};

test("openapi_lists_all_resources", async () => {
  const response = loader({ request: new Request(`${ORIGIN}/openapi.json`) });
  const document = await response.json();

  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("application/json");
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=300");

  expect(document.openapi).toMatch(/^3\.1\.\d+$/);
  expect(document.info).toEqual({
    title: expect.stringMatching(/./),
    description: expect.stringMatching(/./),
    version: expect.stringMatching(/^\d+\.\d+\.\d+$/),
  });
  expect(document.servers).toEqual([{ url: ORIGIN }]);
  expect(Object.keys(document.paths).sort()).toEqual(
    Object.keys(ENDPOINTS)
      .map((slug) => `/api/v1/${slug}`)
      .sort(),
  );

  for (const [slug, toolName] of Object.entries(ENDPOINTS)) {
    const { get } = document.paths[`/api/v1/${slug}`];

    expect(get.operationId, slug).toBe(toolName);
    expect(get.summary, slug).toBeTruthy();
    expect(get.description, slug).toBeTruthy();

    // 除了生日的日期，參數都有預設值或可省略，並列出可用的值
    const location = slug in LOCATIONS ? LOCATIONS[slug] : CITY;
    if (location) {
      const { name, ids, ...defaults } = location;
      expect(get.parameters, slug).toContainEqual({
        name,
        in: "query",
        required: false,
        description: expect.stringMatching(/./),
        schema: { type: "string", enum: ids, ...defaults },
      });
    }
    for (const parameter of get.parameters) {
      const required = slug === "birthday" && parameter.name === "date";
      expect(parameter, slug).toMatchObject({ in: "query", required });
      expect(parameter.description, `${slug} ${parameter.name}`).toBeTruthy();
      expect(parameter.schema.type, `${slug} ${parameter.name}`).toBeTruthy();
    }

    expect(Object.keys(get.responses), slug).toEqual(["200", "400", "429", "500", "503"]);
    expect(get.responses[503].description, slug).toMatch(
      /^The external data source .* Try again in/,
    );
    expect(get.responses[503].headers, slug).toHaveProperty("Retry-After");
    for (const [status, { description, content }] of Object.entries<any>(get.responses)) {
      const { schema } = content["application/json"];
      expect(description, `${slug} ${status}`).toBeTruthy();
      expect(schema.required, `${slug} ${status}`).toEqual(
        status === "200" ? ["data", "meta"] : ["error"],
      );
    }
  }

  // 已有 format 的欄位不附正規表示式，避免文件過長
  expect(JSON.stringify(document)).toContain('"format":"date-time"');
  expect(JSON.stringify(document)).not.toMatch(/"format":"[^"]+","pattern"/);

  // 代碼欄位列出所有可能的值
  const getDataSchema = (slug: string) =>
    document.paths[`/api/v1/${slug}`].get.responses["200"].content["application/json"].schema
      .properties.data.properties;
  const { phase } = getDataSchema("tonight").moon.properties;
  expect(phase.enum).toHaveLength(8);
  expect(getDataSchema("moon").now.properties.phase).toEqual(phase);
  expect(getDataSchema("moon").calendar.properties.days.items.properties.phase).toEqual(phase);
  expect(getDataSchema("eclipses").upcoming.items.properties.kind.enum).toContain("hybrid");

  const getParameterNames = (slug: string) =>
    document.paths[`/api/v1/${slug}`].get.parameters.map(({ name }: { name: string }) => name);
  expect(getParameterNames("moon")).toEqual(["city", "lang", "date", "month"]);
  expect(getParameterNames("full-moons")).toEqual(["city", "lang", "year"]);
  expect(getParameterNames("solar-system")).toEqual(["city", "lang", "date"]);
  expect(getParameterNames("constellations")).toEqual(["city", "lang", "date", "id"]);
  expect(getParameterNames("street-sunsets")).toEqual(["year", "lang"]);
  expect(getParameterNames("aurora")).toEqual(["place", "lang"]);
  expect(getParameterNames("events")).toEqual(["city", "lang", "limit"]);
});
