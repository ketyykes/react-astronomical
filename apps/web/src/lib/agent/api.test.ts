import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { moon } from "@/lib/agent/resources/moon.server";
import { getUpcomingPlanetEvents } from "@/lib/astronomy/planet-events.server";
import { getPlanetSeasons } from "@/lib/astronomy/planet-seasons.server";
import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import { CITIES, resolveCity } from "@/lib/cities";
import { toLocalIso } from "@/lib/format-time";
import { action, loader } from "@/routes/api.v1.$";

const ORIGIN = "https://example.com";
const NOW = new Date("2026-12-27T10:00:00Z");

function createArgs(path: string, search = "", method = "GET") {
  const request = new Request(`${ORIGIN}/api/v1/${path}${search}`, { method });
  return { request, params: { "*": path } };
}

const QUERY_URLS: Record<string, string> = {
  launches: "https://ll.thespacedevs.com/2.3.0/launches/upcoming/",
  iss: "https://api.wheretheiss.at/v1/satellites/25544",
  aurora: "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json",
};

describe("公開 API", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("tonight_endpoint_returns_city_sky", async () => {
    const response = await loader(createArgs("tonight", "?city=tokyo&lang=en"));
    const { data, meta } = await response.json();
    const expected = getTonight(NOW, resolveCity("tokyo"));

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=300");
    expect(meta.generatedAt).toBe(NOW.toISOString());
    expect(data.city).toMatchObject({ id: "tokyo", name: "Tokyo", timeZone: "Asia/Tokyo" });
    // 東京 12 月 27 日日落、隔天 06:49:48 日出（UTC+9），四捨五入到分
    expect(data.night).toBe("2026-12-27");
    expect(data.sunset).toMatch(/^2026-12-27T16:3\d:00\+09:00$/);
    expect(data.sunrise).toBe("2026-12-28T06:50:00+09:00");

    // 網址結尾多一個斜線時結果相同
    expect((await loader(createArgs("tonight/"))).status).toBe(200);
    expect(data.moon).toMatchObject({ phase: "waningGibbous", phaseName: "waning gibbous" });
    expect(data.visiblePlanets.length).toBeGreaterThan(0);
    expect(data.visiblePlanets.map(({ id }: { id: string }) => id)).toEqual(
      expected.planets.map(({ id }) => id),
    );
  });

  test("planets_endpoint_returns_all_planets", async () => {
    const response = await loader(createArgs("planets", "?city=london&lang=en"));
    expect(response.status).toBe(200);

    const { data, meta } = await response.json();
    const city = resolveCity("london");
    const night = getPlanetNight(NOW, city);
    const events = getUpcomingPlanetEvents(NOW, city);
    // JSON 回應中的時刻是字串，數值與 API 一樣四捨五入到小數一位
    const toIso = (date: Date | null) => date && toLocalIso(date, city.timeZone);
    // JSON 不保留 -0，加 0 讓兩邊一致
    const toTenth = (value: number) => Number(value.toFixed(1)) + 0;

    expect(meta.url).toBe(`${ORIGIN}/en/planets?city=london`);
    expect(data.city).toMatchObject({ id: "london", timeZone: "Europe/London" });
    expect(data).toMatchObject({
      sunset: toIso(night.sunset),
      darkStart: toIso(night.darkStart),
      darkEnd: toIso(night.darkEnd),
      astronomicalDuskEnd: toIso(night.duskEnd),
      astronomicalDawnStart: toIso(night.dawnStart),
      sunrise: toIso(night.sunrise),
    });

    expect(data.planets).toHaveLength(7);
    // 午夜後的日期是當天早上
    const { beforeMidnight, afterMidnight } = getPlanetSeasons("2026-12-27", city)!.planets[4];
    const saturn = { planet: "saturn", name: "Saturn" };
    expect(
      data.visibleSeasons.filter((item: { planet: string }) => item.planet === "saturn"),
    ).toEqual([
      ...beforeMidnight.map(({ first, last, hasStarted, continues }) => ({
        ...saturn,
        session: "beforeMidnight",
        start: first,
        end: last,
        startsEarlier: hasStarted,
        endsLater: continues,
      })),
      ...afterMidnight.map(({ first, last, hasStarted, continues }) => ({
        ...saturn,
        session: "afterMidnight",
        start: addDays(first, 1),
        end: addDays(last, 1),
        startsEarlier: hasStarted,
        endsLater: continues,
      })),
    ]);
    expect(beforeMidnight.map(({ hasStarted }) => hasStarted)).toEqual([true, false]);
    expect(data.planets).toMatchObject(
      night.planets.map((planet) => {
        const { id, equipment, isVisible } = planet;
        if (!planet.isVisible) {
          return { id, equipment, isVisible, reason: planet.reason };
        }
        return {
          id,
          equipment,
          isVisible,
          visibleFrom: toIso(planet.start),
          visibleUntil: toIso(planet.end),
          period: planet.period,
          bestTime: toIso(planet.bestTime),
          altitudeDegrees: toTenth(planet.altitude),
          azimuthDegrees: toTenth(planet.azimuth),
          magnitude: toTenth(planet.magnitude),
          constellation: { id: planet.constellation },
        };
      }),
    );

    expect(new Set(events.map(({ type }) => type))).toEqual(
      new Set(["opposition", "elongation", "conjunction"]),
    );
    expect(data.events).toHaveLength(events.length);
    expect(data.events).toMatchObject(
      events.map((event) => {
        const { view } = event;
        const localView = view.isVisible
          ? {
              isVisible: true,
              bestTime: toIso(view.bestTime),
              altitudeDegrees: toTenth(view.altitude),
              azimuthDegrees: toTenth(view.azimuth),
            }
          : { isVisible: false, reason: view.reason };
        const item = {
          type: event.type,
          planets: event.type === "conjunction" ? event.planets : [event.planet],
          equipment: event.type === "opposition" ? event.view.equipment : "nakedEye",
          peakTime: toIso(event.time),
          viewTime: toIso(event.date),
          localView,
        };
        if (event.type === "conjunction") {
          return { ...item, separationDegrees: event.separation };
        }
        if (event.type === "elongation") {
          return { ...item, sunSeparationDegrees: event.separation, direction: event.direction };
        }
        return item;
      }),
    );
  });

  test("conjunction_name_matches_between_endpoints", async () => {
    const getConjunction = async (path: string, search: string) => {
      const response = await loader(createArgs(path, search));
      const { data } = await response.json();
      return data.events.find(({ type }: { type: string }) => type === "conjunction");
    };

    for (const [lang, name] of [
      ["zh-TW", "火星與木星相合"],
      ["en", "Conjunction of Mars and Jupiter"],
    ]) {
      const event = await getConjunction("events", `?city=taipei&lang=${lang}&limit=20`);
      const planetEvent = await getConjunction("planets", `?city=taipei&lang=${lang}`);

      expect(event.name).toBe(name);
      expect(planetEvent.name).toBe(name);
    }
  });

  test("api_meta_links_to_page", async () => {
    const getMeta = async (search: string) => {
      const response = await loader(createArgs("eclipses", search));
      return (await response.json()).meta;
    };

    const meta = await getMeta("?city=taipei&lang=zh-TW");
    expect(meta.url).toBe(`${ORIGIN}/eclipses`);
    expect(meta.sources.length).toBeGreaterThan(0);
    expect(meta.sources[0]).toEqual({
      name: expect.any(String),
      url: expect.stringMatching(/^https:/),
    });

    // 引用的網頁要顯示同一個城市的資料
    expect((await getMeta("?city=tokyo&lang=en")).url).toBe(`${ORIGIN}/en/eclipses?city=tokyo`);
  });

  test("api_lists_rates_by_sky", async () => {
    const response = await loader(createArgs("meteor-showers", ""));
    const { data } = await response.json();
    for (const { bestViewing } of data.showers) {
      if (!bestViewing) continue;
      const { city, suburb, dark } = bestViewing.bySky;
      expect(dark).toBe(bestViewing.meteorsPerHour);
      expect(suburb).toBeLessThanOrEqual(dark);
      expect(city).toBeLessThanOrEqual(suburb);
    }
  });

  test("api_lists_next_total_eclipse", async () => {
    const load = async (city: string) =>
      (await (await loader(createArgs("eclipses", `?city=${city}`))).json()).data;
    expect((await load("sydney")).nextTotalSolar).toEqual({
      time: "2028-07-22T14:01:24+10:00",
      id: "total-solar-eclipse-2028-07-22",
    });
    expect(await load("taipei")).toMatchObject({ nextTotalSolar: null, nextAnnularSolar: null });
    expect((await load("new-york")).nextTotalSolar).toMatchObject({ id: null });
  });

  test("eclipses_endpoint_lists_path_regions", async () => {
    const getRegions = async (lang: string) => {
      const { data } = await (await loader(createArgs("eclipses", `?lang=${lang}`))).json();
      const items: { id: string; type: string; kind: string; pathRegions: string | null }[] =
        data.upcoming;
      return items;
    };
    const find = (items: Awaited<ReturnType<typeof getRegions>>) =>
      items.find(({ id }) => id === "total-solar-eclipse-2027-08-02")?.pathRegions;

    const items = await getRegions("zh-TW");
    expect(find(items)).toContain("埃及");
    expect(find(await getRegions("en"))).toContain("Egypt");
    // 日偏食與月食沒有全食帶或環食帶
    for (const { id, type, kind, pathRegions } of items) {
      const hasPath = type === "solar" && kind !== "partial";
      expect(pathRegions !== null, id).toBe(hasPath);
    }
  });

  test("invalid_city_returns_400_with_options", async () => {
    const response = await loader(createArgs("tonight", "?city=atlantis"));
    const { error } = await response.json();

    expect(response.status).toBe(400);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(error.code).toBe("invalid_parameters");
    for (const { id } of CITIES) {
      expect(error.message).toContain(id);
    }
    expect(error.details).toEqual([{ parameter: "city", message: expect.any(String) }]);
  });

  test("unknown_parameter_returns_400", async () => {
    const getError = async (resource: string, search: string) => {
      const response = await loader(createArgs(resource, search));
      expect(response.status).toBe(400);
      return (await response.json()).error;
    };

    const error = await getError("tonight", "?location=tokyo");
    expect(error.code).toBe("invalid_parameters");
    expect(error.message).toContain("city");
    expect(error.message).toContain("lang");
    expect(error.details).toEqual([{ parameter: "location", message: expect.any(String) }]);

    // 各端點列出自己的參數，並與其他錯誤一起回報
    const { details } = await getError("moon", "?city=atlantis&day=1&year=2027");
    expect(details).toEqual([
      { parameter: "city", message: expect.any(String) },
      { parameter: "day", message: expect.stringContaining("month") },
      { parameter: "year", message: expect.stringContaining("month") },
    ]);
  });

  test("unknown_endpoint_returns_json_404", async () => {
    for (const path of ["unknown", "tonight/extra", ""]) {
      const response = await loader(createArgs(path));
      const { error } = await response.json();

      expect(response.status, path).toBe(404);
      expect(response.headers.get("Content-Type")).toBe("application/json");
      expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(error.code).toBe("not_found");
      expect(error.message).toContain("tonight");
    }
  });

  test("calculation_failure_returns_json_500", async () => {
    const failure = new Error("secret detail");
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(moon, "load").mockImplementation(() => {
      throw failure;
    });

    const response = await loader(createArgs("moon"));
    const body = await response.text();

    expect(response.status).toBe(500);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(JSON.parse(body).error).toEqual({
      code: "internal_error",
      message: expect.any(String),
      details: null,
    });
    expect(body).not.toContain(failure.message);
    expect(logError).toHaveBeenCalledWith(expect.any(String), failure);
  });

  test("solar_system_names_nearest_planet", async () => {
    const response = await loader(createArgs("solar-system", "?date=2026-12-28"));
    expect((await response.json()).data).toMatchObject({
      nearestToEarth: "venus",
      farthestFromEarth: "neptune",
    });
  });

  test("missing_source_returns_503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Too Many Requests", { status: 429 })),
    );
    // 失敗時會記錄原因，測試中不輸出
    vi.spyOn(console, "error").mockImplementation(() => {});

    for (const resource of ["launches", "iss", "aurora"]) {
      const response = await loader(createArgs(resource));

      expect(response.status).toBe(503);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(Number(response.headers.get("Retry-After")), resource).toBeGreaterThan(0);
      const { error } = await response.json();
      expect(error.code).toBe("source_unavailable");
      expect(error.message).toMatch(/Try again in \d+ minutes/);
      // 附上可以直接查詢來源的網址；瀏覽器端的代理也讀得到重試時間
      expect(error.message).toContain(QUERY_URLS[resource]);
      expect(response.headers.get("Access-Control-Expose-Headers")).toBe("Retry-After");
    }
  });

  test("api_allows_cross_origin_reads", async () => {
    const response = await loader(createArgs("moon"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");

    const preflight = await loader(createArgs("moon", "", "OPTIONS"));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(preflight.headers.get("Access-Control-Allow-Methods")).toBe("GET, HEAD, OPTIONS");

    // 唯讀：其他方法一律拒絕，錯誤內容仍可跨網域讀取
    const rejected = action();
    expect(rejected.status).toBe(405);
    expect(rejected.headers.get("Allow")).toBe("GET, HEAD, OPTIONS");
    expect(rejected.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });
});
