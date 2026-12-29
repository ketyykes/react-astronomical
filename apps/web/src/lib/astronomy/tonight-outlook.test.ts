import { describe, expect, test } from "vite-plus/test";

import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { getPlanetsTonight, getTonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { type CityId, resolveCity } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import type { WeatherForecast } from "@/lib/weather.server";

const HOUR = 3_600_000;

// 從 start 起的逐時總雲量
function createForecast(start: string, clouds: number[]): WeatherForecast {
  const from = Date.parse(start);
  return {
    updatedAt: new Date(from),
    clouds: new Map(clouds.map((cloud, index) => [from + index * HOUR, cloud])),
  };
}

function getOutlook(time: string, cityId: CityId, forecast: WeatherForecast | null) {
  const now = new Date(time);
  const city = resolveCity(cityId);
  const night = getPlanetNight(now, city);
  const outlook = getTonightOutlook(now, city, forecast, night);
  return { outlook, planets: getPlanetsTonight(now, city, night.planets, outlook, forecast) };
}

// 2026-12-29 當天的實際預報
const TAIPEI_CLOUDS = createForecast(
  "2026-12-29T18:00:00+08:00",
  [77, 100, 100, 100, 100, 98, 100, 100, 100, 98, 68, 55, 42],
);
const LONDON_CLOUDS = createForecast("2026-12-29T02:00:00Z", [76, 97, 100, 84, 6]);

describe("今晚的結論", () => {
  test("outlook_before_dark_follows_rating", () => {
    const getAfternoon = (clouds: number[] | null) =>
      getOutlook(
        "2026-12-29T11:00:00+08:00",
        "taipei",
        clouds && createForecast("2026-12-29T18:00:00+08:00", clouds),
      ).outlook;

    expect(getOutlook("2026-12-29T11:00:00+08:00", "taipei", TAIPEI_CLOUDS).outlook).toMatchObject({
      stage: "before",
      verdict: "mixed",
      cloud: null,
      window: { start: new Date("2026-12-30T04:00:00+08:00"), cloud: expect.closeTo(62.5, 0) },
      minCloud: null,
    });
    expect(getAfternoon(Array(13).fill(20))).toMatchObject({ verdict: "clear", minCloud: null });
    expect(getAfternoon(Array(13).fill(85))).toMatchObject({
      verdict: "cloudy",
      window: null,
      minCloud: 85,
    });
    // 沒有預報，或只涵蓋不到一半的天黑時段
    for (const clouds of [null, Array(4).fill(85)]) {
      expect(getAfternoon(clouds)).toMatchObject({ verdict: null, window: null, minCloud: null });
    }
  });

  test("outlook_after_dark_uses_current_cloud", () => {
    const getVerdict = (cloud: number) =>
      getOutlook(
        "2026-12-29T02:48:00Z",
        "london",
        createForecast("2026-12-29T02:00:00Z", [cloud, 97, 100, 84, 6]),
      ).outlook;

    // 以畫面上顯示的整數判斷，數字才會和標準相符
    for (const [cloud, verdict, shown] of [
      [29.4, "clear", 29],
      [29.6, "mixed", 30],
      [69.4, "mixed", 69],
      [69.6, "cloudy", 70],
    ] as const) {
      expect(getVerdict(cloud), String(cloud)).toMatchObject({
        stage: "during",
        verdict,
        cloud: shown,
      });
    }
    // 仍附上接下來雲最少的時段
    expect(getVerdict(76).window).toMatchObject({
      start: new Date("2026-12-29T06:00:00Z"),
      cloud: 6,
    });
    // 接下來一直多雲
    expect(
      getOutlook(
        "2026-12-29T02:48:00Z",
        "london",
        createForecast("2026-12-29T02:00:00Z", [90, 97, 100, 84, 88]),
      ).outlook,
    ).toMatchObject({ window: null, minCloud: 84 });
    expect(getOutlook("2026-12-29T02:48:00Z", "london", null).outlook).toMatchObject({
      stage: "during",
      verdict: null,
      cloud: null,
    });
  });

  test("outlook_is_over_after_dawn", () => {
    // 台北 12/30 約 6:13 天色開始太亮，6:38 日出
    const { outlook, planets } = getOutlook("2026-12-30T06:20:00+08:00", "taipei", TAIPEI_CLOUDS);
    expect(outlook).toMatchObject({ stage: "after", verdict: null, cloud: null, window: null });
    expect(outlook.sunrise?.toISOString()).toMatch(/^2026-12-29T22:3/);
    expect(planets.every((planet) => !planet.isVisible || planet.current === null)).toBe(true);

    // 天黑的時段已經結束、天色還夠暗：照現在的雲量說
    expect(getOutlook("2026-12-30T06:05:00+08:00", "taipei", TAIPEI_CLOUDS).outlook).toMatchObject({
      stage: "during",
      verdict: "mixed",
      cloud: 42,
      window: null,
      minCloud: null,
    });
    // 日出後改說下一晚
    expect(getOutlook("2026-12-30T06:45:00+08:00", "taipei", TAIPEI_CLOUDS).outlook).toMatchObject({
      stage: "before",
      verdict: null,
    });
  });
});

describe("行星與現在的時刻", () => {
  function getStates({ planets }: ReturnType<typeof getOutlook>) {
    return Object.fromEntries(
      planets.flatMap((planet) => (planet.isVisible ? [[planet.id, planet.current?.state]] : [])),
    );
  }

  test("outlook_names_planets_in_clearest_window", () => {
    const { planets } = getOutlook("2026-12-29T11:00:00+08:00", "taipei", TAIPEI_CLOUDS);
    const inWindow = planets.filter((planet) => planet.isVisible && planet.isUpInWindow);
    // 土星 23:13 起就太低，不在凌晨的時段裡
    expect(inWindow.map(({ id }) => id)).toEqual(["venus", "mars", "jupiter"]);

    // 要有半小時在天上：土星與 22 點起的時段重疊 73 分鐘，與 23 點起的只有 13 分鐘
    const isSaturnUp = (clouds: number[]) =>
      getOutlook(
        "2026-12-29T11:00:00+08:00",
        "taipei",
        createForecast("2026-12-29T18:00:00+08:00", clouds),
      ).planets.find((planet) => planet.isVisible && planet.id === "saturn");
    expect(isSaturnUp([90, 90, 90, 90, 9, 9, 90, 90, 90, 90, 90, 90])).toMatchObject({
      isUpInWindow: true,
    });
    expect(isSaturnUp([90, 90, 90, 90, 90, 9, 9, 90, 90, 90, 90, 90])).toMatchObject({
      isUpInWindow: false,
    });
    // 天色夠暗之前沒有目前的狀態
    expect(getStates({ planets } as ReturnType<typeof getOutlook>)).toEqual({
      venus: undefined,
      mars: undefined,
      jupiter: undefined,
      saturn: undefined,
      uranus: undefined,
      neptune: undefined,
    });
  });

  test("outlook_splits_planets_by_state", () => {
    expect(getStates(getOutlook("2026-12-29T02:48:00Z", "london", LONDON_CLOUDS))).toMatchObject({
      venus: "later",
      mars: "up",
      jupiter: "up",
      saturn: "set",
    });
    // 土星 23:05 降到 10 度以下，00:13 才落下
    const getSaturn = (time: string) => getStates(getOutlook(time, "london", null)).saturn;
    expect(getSaturn("2026-12-28T23:00:00Z")).toBe("up");
    expect(getSaturn("2026-12-28T23:30:00Z")).toBe("low");
    expect(getSaturn("2026-12-29T00:10:00Z")).toBe("low");
    expect(getSaturn("2026-12-29T00:16:00Z")).toBe("set");
    // 天王星要天色全暗才看得到，天亮前仍在高處，但天色已經太亮
    expect(getStates(getOutlook("2027-09-15T05:00:00+08:00", "taipei", null)).uranus).toBe(
      "bright",
    );
  });

  test("planet_cloud_range_covers_its_window", () => {
    const getClouds = (time: string, city: CityId, forecast: WeatherForecast | null) =>
      Object.fromEntries(
        getOutlook(time, city, forecast).planets.flatMap((planet) =>
          planet.isVisible ? [[planet.id, planet.clouds]] : [],
        ),
      );
    // 土星在天上的時段是 17:38 到 23:13，金星是 03:55 到 06:13
    const clouds = [80, 77, 100, 100, 100, 100, 98, 100, 100, 100, 98, 68, 55, 42];
    const from = "2026-12-29T17:00:00+08:00";
    const afternoon = "2026-12-29T11:00:00+08:00";
    expect(getClouds(afternoon, "taipei", createForecast(from, clouds))).toMatchObject({
      saturn: { min: 77, max: 100 },
      venus: { min: 42, max: 98 },
    });
    // 少了開頭那一小時，或沒有預報
    expect(getClouds(afternoon, "taipei", TAIPEI_CLOUDS).saturn).toBeNull();
    expect(getClouds(afternoon, "taipei", null).venus).toBeNull();
    // 夜裡只看還沒過去的部分；已經結束的沒有
    expect(
      getClouds(
        "2026-12-29T02:48:00Z",
        "london",
        createForecast("2026-12-29T02:00:00Z", [76, 97, 100, 84, 6, 9]),
      ),
    ).toMatchObject({ jupiter: { min: 6, max: 100 }, venus: { min: 6, max: 84 }, saturn: null });
    // 土星 23:05 就太低，同一個小時裡也不再列出
    expect(
      getClouds(
        "2026-12-28T23:30:00Z",
        "london",
        createForecast("2026-12-28T23:00:00Z", Array(9).fill(50)),
      ),
    ).toMatchObject({ jupiter: { min: 50, max: 50 }, saturn: null });
  });

  test("outlook_gives_directions_after_dark", () => {
    const { planets } = getOutlook("2026-12-29T02:48:00Z", "london", LONDON_CLOUDS);
    const getDirection = (id: string) => {
      const planet = planets.find((item) => item.id === id);
      return planet?.isVisible && planet.current && getDirectionKey(planet.current.azimuth);
    };
    expect(getDirection("jupiter")).toBe("s");
    expect(getDirection("mars")).toBe("se");
  });
});
