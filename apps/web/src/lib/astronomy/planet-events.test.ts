import { Body, Equator, Horizon, Observer, SearchAltitude } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { getNextOppositions } from "@/lib/astronomy/mars.server";
import {
  getNextHighlights,
  getPlanetEvents,
  getUpcomingPlanetEvents,
  type PlanetEvent,
} from "@/lib/astronomy/planet-events.server";
import { getPlanetNight, type PlanetId } from "@/lib/astronomy/planets.server";
import { CITIES, resolveCity, type City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const BODIES: Record<PlanetId, Body> = {
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
};

function getEvents2027(city: City = resolveCity("taipei")) {
  return [
    ...getPlanetEvents(
      new Date("2027-01-01T00:00:00+08:00"),
      new Date("2028-01-01T00:00:00+08:00"),
      city,
    ),
  ];
}

function filterType<T extends PlanetEvent["type"]>(events: PlanetEvent[], type: T) {
  return events.filter((event): event is Extract<PlanetEvent, { type: T }> => event.type === type);
}

function getHoursFrom(time: Date, reference: string) {
  return Math.abs(time.getTime() - Date.parse(`${reference}+08:00`)) / HOUR;
}

function getAltitude(body: Body, date: Date, city: City) {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const { ra, dec } = Equator(body, date, observer, true, true);
  return Horizon(date, observer, ra, dec).altitude;
}

describe("行星大事的時刻", () => {
  // 日本國立天文台 2027 年天象，以台灣時間表示
  test("planet_events_match_reference", () => {
    const oppositions = [
      ["jupiter", "2027-02-11T08:29"],
      ["mars", "2027-02-19T23:51"],
      ["neptune", "2027-09-28T22:19"],
      ["saturn", "2027-10-18T08:36"],
      ["uranus", "2027-11-30T17:22"],
    ] as const;
    const elongations = [
      ["venus", "west", "2027-01-04T02:00", 46 + 57 / 60],
      ["mercury", "east", "2027-02-03T14:00", 18 + 19 / 60],
      ["mercury", "west", "2027-03-17T15:00", 27 + 38 / 60],
      ["mercury", "east", "2027-05-28T18:00", 22 + 55 / 60],
      ["mercury", "west", "2027-07-16T03:00", 20 + 42 / 60],
      ["mercury", "east", "2027-09-25T06:00", 26 + 16 / 60],
      ["mercury", "west", "2027-11-04T17:00", 18 + 46 / 60],
    ] as const;
    const events = getEvents2027();

    const actualOppositions = filterType(events, "opposition");
    expect(actualOppositions.map(({ planet }) => planet)).toEqual(
      oppositions.map(([planet]) => planet),
    );
    oppositions.forEach(([planet, time], i) => {
      expect(getHoursFrom(actualOppositions[i].time, time), planet).toBeLessThanOrEqual(1);
    });

    const actualElongations = filterType(events, "elongation");
    expect(actualElongations.map(({ planet, direction }) => [planet, direction])).toEqual(
      elongations.map(([planet, direction]) => [planet, direction]),
    );
    elongations.forEach(([planet, , time, separation], i) => {
      expect(getHoursFrom(actualElongations[i].time, time), planet).toBeLessThanOrEqual(24);
      expect(Math.abs(actualElongations[i].separation - separation)).toBeLessThan(0.05);
    });
  });

  // JPL Horizons 逐時地心視座標的最小角距，以台灣時間表示
  test("conjunction_separations_match_reference", () => {
    const conjunctions = [
      ["mars", "jupiter", "2027-03-31T13:00", 4.29],
      ["mercury", "saturn", "2027-04-19T21:00", 0.56],
      ["venus", "saturn", "2027-05-08T03:00", 0.61],
      ["mercury", "venus", "2027-07-01T16:00", 4.56],
      ["mercury", "venus", "2027-08-11T14:00", 0.51],
      ["mercury", "jupiter", "2027-08-20T07:00", 0.62],
      ["venus", "jupiter", "2027-08-26T11:00", 0.49],
      ["mercury", "venus", "2027-10-11T22:00", 3.78],
      ["venus", "mars", "2027-11-25T09:00", 0.31],
    ] as const;

    const actual = filterType(getEvents2027(), "conjunction");
    expect(actual.map(({ planets }) => planets)).toEqual(conjunctions.map(([a, b]) => [a, b]));
    conjunctions.forEach(([, , time, separation], i) => {
      expect(getHoursFrom(actual[i].time, time), time).toBeLessThanOrEqual(2);
      expect(Math.abs(actual[i].separation - separation), time).toBeLessThanOrEqual(0.02);
    });
  });

  test("mars_oppositions_match_mars_page", () => {
    const from = new Date("2026-01-01T00:00:00Z");
    const until = new Date("2036-01-01T00:00:00Z");
    const actual = filterType([...getPlanetEvents(from, until, CITIES[0])], "opposition").filter(
      ({ planet }) => planet === "mars",
    );

    expect(actual.length).toBeGreaterThan(3);
    getNextOppositions(from, actual.length).forEach(({ time }, i) => {
      expect(Math.abs(actual[i].time.getTime() - time.getTime())).toBeLessThan(2000);
    });
  });

  test("planet_events_cover_coming_years", () => {
    for (let year = 0; year < 3; year++) {
      const from = new Date(Date.now() + year * 365 * DAY);
      const to = new Date(from.getTime() + 366 * DAY);
      const events = [...getPlanetEvents(from, to, CITIES[0])];

      for (const type of ["opposition", "elongation", "conjunction"] as const) {
        expect(filterType(events, type).length, `${year} ${type}`).toBeGreaterThan(0);
      }
      const times = events.map(({ time }) => time.getTime());
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
  });
});

describe("行星大事的當地可見性", () => {
  test.each(CITIES)("conjunction_near_sun_is_not_visible $id", (city) => {
    const events = getPlanetEvents(
      new Date("2027-08-26T00:00:00+08:00"),
      new Date("2027-08-27T00:00:00+08:00"),
      city,
    );

    expect([...events]).toMatchObject([
      {
        type: "conjunction",
        planets: ["venus", "jupiter"],
        view: { isVisible: false, reason: "nearSun" },
      },
    ]);
  });

  test("conjunction_near_sun_matches_planet_night_threshold", () => {
    // 相合當下離太陽 15.92 度，低於行星當夜計算的 16 度門檻；
    // 隔天清晨水星已離太陽較遠，雪梨的兩顆行星都升到 10 度以上
    const getView = (city: string) => {
      const from = new Date("2029-05-24T00:00:00Z");
      const [event] = getPlanetEvents(from, new Date("2029-05-25T00:00:00Z"), resolveCity(city));
      expect(event).toMatchObject({ planets: ["mercury", "saturn"], sunSeparation: 15.92 });
      return event.view;
    };

    expect(getView("london")).toEqual({ isVisible: false, reason: "nearSun" });
    expect(getView("sydney")).toMatchObject({ isVisible: true });
  });

  test("conjunction_view_is_local", () => {
    const conjunctions = filterType(getEvents2027(), "conjunction");
    const dawn = conjunctions.find(({ planets }) => planets.join() === "venus,saturn")?.view;
    const dusk = conjunctions.find(({ planets }) => planets.join() === "venus,mars")?.view;

    if (!dawn?.isVisible || !dusk?.isVisible) {
      throw new Error("兩次相合在台北都應該看得到");
    }
    // 清晨約 04:50，東方約 11 度
    expect(getHoursFrom(dawn.bestTime, "2027-05-08T04:50")).toBeLessThan(0.25);
    expect(Math.abs(dawn.altitude - 11)).toBeLessThan(2);
    expect(Math.abs(dawn.azimuth - 90)).toBeLessThan(22.5);
    expect(dawn.isMorning).toBe(true);
    // 傍晚約 17:30，西南方約 15 度
    expect(getHoursFrom(dusk.bestTime, "2027-11-25T17:30")).toBeLessThan(24.25);
    expect(Math.abs(dusk.altitude - 15)).toBeLessThan(2);
    expect(Math.abs(dusk.azimuth - 225)).toBeLessThan(22.5);
    expect(dusk.isMorning).toBe(false);
  });

  test.each(["taipei", "singapore", "sydney", "london"])(
    "planet_event_views_meet_visibility_rules %s",
    (cityId) => {
      const city = resolveCity(cityId);
      const observer = new Observer(city.latitude, city.longitude, 0);

      for (const event of getEvents2027(city)) {
        if (event.type === "opposition") {
          const isFaint = event.planet === "uranus" || event.planet === "neptune";
          expect(event.view, event.planet).toMatchObject({
            isVisible: true,
            period: "allNight",
            equipment: isFaint ? "binoculars" : "nakedEye",
          });
          // 與行星頁當夜的資料相同
          expect(getPlanetNight(event.time, city).planets).toContainEqual(event.view);
          continue;
        }

        const planets = event.type === "conjunction" ? event.planets : [event.planet];
        const getLowest = (date: Date) =>
          Math.min(...planets.map((id) => getAltitude(BODIES[id], date, city)));

        // 前後各一天內太陽在 -6 度的時刻；大距只看該看的那一側
        const twilights = ([1, -1] as const)
          .filter(
            (direction) =>
              event.type === "conjunction" || (event.direction === "west" ? 1 : -1) === direction,
          )
          .flatMap((direction) =>
            [event.time, new Date(event.time.getTime() - DAY)].map(
              (from) => SearchAltitude(Body.Sun, observer, direction, from, 2, -6)!.date,
            ),
          );
        const highest = Math.max(...twilights.map(getLowest));
        const label = `${event.type} ${planets.join()}`;

        expect(event.view.isVisible, label).toBe(highest >= 10);
        if (event.view.isVisible) {
          expect(event.view.altitude, label).toBeCloseTo(highest, 1);
          // 時刻四捨五入到分，太陽半分鐘最多移動 0.13 度
          expect(Math.abs(getAltitude(Body.Sun, event.view.bestTime, city) + 6)).toBeLessThan(0.13);
        }
      }
    },
  );
});

describe("未來 12 個月的行星大事", () => {
  const taipei = resolveCity("taipei");

  function getComingEvents(now: string, city = taipei) {
    return getUpcomingPlanetEvents(new Date(`${now}+08:00`), city);
  }

  function getNames(now: string) {
    return getComingEvents(now).map((event) => {
      const planets = event.type === "conjunction" ? event.planets.join("-") : event.planet;
      return `${event.type} ${planets} ${getLocalDate(event.date, taipei.timeZone)}`;
    });
  }

  test("ongoing_planet_event_stays_until_sunrise", () => {
    // 金土相合：最接近的時刻是 03:00，清晨 04:50 左右才看得到
    const conjunction = "conjunction venus-saturn 2027-05-08";
    expect(getNames("2027-05-08T04:00")[0]).toBe(conjunction);
    expect(getNames("2027-05-08T12:00")).not.toContain(conjunction);

    // 木星衝：觀賞夜到隔天日出才結束
    const opposition = "opposition jupiter 2027-02-11";
    expect(getNames("2027-02-12T02:00")[0]).toBe(opposition);
    expect(getNames("2027-02-12T12:00")).not.toContain(opposition);
  });

  test("planet_events_cover_twelve_months_in_order", () => {
    for (const id of ["taipei", "london", "sydney"]) {
      const events = getComingEvents("2027-06-21T12:00", resolveCity(id));
      const dates = events.map(({ date }) => date.getTime());

      expect(dates).toEqual([...dates].sort((a, b) => a - b));
      expect(events.at(-1)!.time.getTime()).toBeGreaterThan(Date.parse("2028-05-01"));
      expect(events.at(-1)!.time.getTime()).toBeLessThanOrEqual(
        Date.parse("2028-06-21T12:00+08:00"),
      );
    }
  });
});

test("next_highlights_of_one_planet", () => {
  const taipei = resolveCity("taipei");
  const now = new Date("2026-12-31T03:00:00+08:00");
  const jupiter = getNextHighlights("jupiter", now, taipei, 5);
  expect(jupiter).toHaveLength(5);
  expect(jupiter.every(({ type, planet }) => type === "opposition" && planet === "jupiter")).toBe(
    true,
  );
  expect(getLocalDate(jupiter[0].time, taipei.timeZone)).toBe("2027-02-11");

  // 內行星只有大距，不會混進和其他行星相合
  const venus = getNextHighlights("venus", now, taipei, 5);
  expect(venus.every(({ type }) => type === "elongation")).toBe(true);
  // 2027 年 1 月 3 日金星西大距
  expect(getLocalDate(venus[0].time, taipei.timeZone)).toBe("2027-01-04");

  // 衝的那一晚還沒過完時仍列出來，天亮以後才換成下一次
  const night = getNextHighlights("jupiter", new Date("2027-02-12T04:00:00+08:00"), taipei, 1);
  expect(night[0].time).toEqual(jupiter[0].time);
  const after = getNextHighlights("jupiter", new Date("2027-02-12T12:00:00+08:00"), taipei, 1);
  expect(after[0].time).toEqual(jupiter[1].time);
});
