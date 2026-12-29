import { AngleFromSun, Body, Equator, Horizon, Observer } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { getPlanetNight, type PlanetId } from "@/lib/astronomy/planets.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity, type City } from "@/lib/cities";

const MINUTE = 60_000;
const BODIES: Record<PlanetId, Body> = {
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
};
const NIGHTS = ["taipei", "singapore", "sydney", "london", "new-york"].flatMap((cityId) =>
  [
    "2026-12-28",
    "2027-02-11",
    "2027-04-20",
    "2027-06-21",
    "2027-08-25",
    // 台北的金星在 5 分鐘門檻的兩側
    "2027-11-08",
    "2027-11-09",
    // 新加坡的木星最高 11.2 度，卻只有 4.74 分鐘
    "2029-10-07",
  ].map((date) => [cityId, date] as const),
);

function getAltitude(body: Body, date: Date, city: City) {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const { ra, dec } = Equator(body, date, observer, true, true);
  return Horizon(date, observer, ra, dec).altitude;
}

// 不依賴實作的時段計算，每 5 分鐘獨立取樣一次夠暗的時刻
function sampleDarkSky(id: PlanetId, sunset: Date, sunrise: Date, city: City) {
  const maxSunAltitude = id === "uranus" || id === "neptune" ? -18 : -6;
  const samples: { time: number; altitude: number }[] = [];
  for (let time = sunset.getTime(); time <= sunrise.getTime(); time += 5 * MINUTE) {
    const date = new Date(time);
    if (getAltitude(Body.Sun, date, city) < maxSunAltitude) {
      samples.push({ time, altitude: getAltitude(BODIES[id], date, city) });
    }
  }
  return samples;
}

function getMeanTime(samples: { time: number }[]) {
  return samples.reduce((sum, { time }) => sum + time, 0) / samples.length;
}

describe("行星當夜可見時段", () => {
  test.each(NIGHTS)("planet_nights_match_tonight %s %s", (cityId, date) => {
    const city = resolveCity(cityId);
    const now = new Date(`${date}T12:00:00Z`);
    const night = getPlanetNight(now, city);
    const tonight = getTonight(now, city);

    expect(night.planets.map(({ id }) => id)).toEqual(Object.keys(BODIES));
    const { sunset, duskEnd, dawnStart, sunrise } = night;
    expect({ sunset, duskEnd, dawnStart, sunrise }).toEqual({
      sunset: tonight.sunset,
      duskEnd: tonight.duskEnd,
      dawnStart: tonight.dawnStart,
      sunrise: tonight.sunrise,
    });

    const nakedEye = night.planets
      .filter((planet) => planet.isVisible)
      .filter(({ equipment }) => equipment === "nakedEye")
      .sort((a, b) => a.bestTime.getTime() - b.bestTime.getTime());
    expect(nakedEye).toMatchObject(
      tonight.planets.map(({ magnitude, ...planet }) => ({
        ...planet,
        // 函式庫重複計算亮度時，最末幾位小數可能不同
        magnitude: expect.closeTo(magnitude, 6),
      })),
    );
  });

  test.each(NIGHTS)("planet_windows_meet_visibility_rules %s %s", (cityId, date) => {
    const city = resolveCity(cityId);
    const { sunset, sunrise, planets } = getPlanetNight(new Date(`${date}T12:00:00Z`), city);

    for (const planet of planets) {
      const samples = sampleDarkSky(planet.id, sunset!, sunrise!, city);
      const visible = samples.filter(({ altitude }) => altitude >= 10);
      if (!planet.isVisible) {
        // 不到 5 分鐘的時段最多取樣到一次
        expect(visible.length, planet.id).toBeLessThanOrEqual(planet.reason === "tooBrief" ? 1 : 0);
        continue;
      }

      const start = planet.start.getTime();
      const end = planet.end.getTime();
      const bestTime = planet.bestTime.getTime();
      // 時段內的取樣全部符合條件，時段外全部不符；起訖四捨五入到分，前後半分鐘的取樣不比較
      const isNearEdge = ({ time }: { time: number }) =>
        Math.min(Math.abs(time - start), Math.abs(time - end)) <= MINUTE / 2 + 1000;
      expect(
        visible.filter((sample) => !isNearEdge(sample)),
        planet.id,
      ).toEqual(
        samples.filter((sample) => sample.time > start && sample.time < end && !isNearEdge(sample)),
      );
      expect(end - start, planet.id).toBeGreaterThanOrEqual(5 * MINUTE);
      expect(bestTime).toBeGreaterThanOrEqual(start);
      expect(bestTime).toBeLessThanOrEqual(end);
      expect(planet.altitude).toBeGreaterThanOrEqual(
        Math.max(...visible.map(({ altitude }) => altitude)) - 0.01,
      );

      const offset = getMeanTime(visible) - getMeanTime(samples);
      const coverage = visible.length / samples.length;
      if (Math.abs(coverage - 0.8) < 0.02) {
        // 剛好在八成門檻附近時，取樣間隔不足以判斷是否為整夜
        continue;
      }
      if (coverage > 0.8) {
        expect(planet.period, planet.id).toBe("allNight");
      } else if (
        visible[0] !== samples[0] &&
        visible.at(-1) !== samples.at(-1) &&
        visible.includes(samples[Math.floor(samples.length / 2)])
      ) {
        expect(planet.period, planet.id).toBe("midnight");
      } else if (Math.abs(offset) > 5 * MINUTE) {
        // 中點幾乎重合時，取樣間隔不足以判斷先後
        expect(planet.period, planet.id).toBe(offset < 0 ? "evening" : "morning");
      }
    }
  });

  test.each(
    ["taipei", "london", "sydney"].flatMap((cityId) =>
      [
        ["jupiter", "2027-02-11"],
        ["mars", "2027-02-20"],
        ["saturn", "2027-10-18"],
      ].map(([id, date]) => [cityId, id, date] as const),
    ),
  )("opposition_night_is_all_night %s %s %s", (cityId, id, date) => {
    const { planets } = getPlanetNight(new Date(`${date}T12:00:00Z`), resolveCity(cityId));

    expect(planets.find((planet) => planet.id === id)).toMatchObject({ period: "allNight" });
  });

  // 倫敦夏季衝的行星很低：天黑後才升到 10 度，天亮前又降到 10 度以下
  test.each([
    ["jupiter", "2031-06-15"],
    ["mars", "2033-06-28"],
  ])("low_opposition_night_is_midnight london %s %s", (id, date) => {
    const night = getPlanetNight(new Date(`${date}T12:00:00Z`), resolveCity("london"));
    const planet = night.planets.find((candidate) => candidate.id === id);

    if (!planet?.isVisible) {
      throw new Error("衝的當晚在倫敦應該看得到");
    }
    expect(planet.period).toBe("midnight");
    expect(planet.start.getTime()).toBeGreaterThan(night.darkStart!.getTime());
    expect(planet.end.getTime()).toBeLessThan(night.darkEnd!.getTime());
  });

  test("window_just_after_dark_is_evening", () => {
    // 當地 21:02–21:59，只比天黑晚 1 分鐘開始，不含天黑期間的中點
    const { planets } = getPlanetNight(new Date("2033-08-14T12:00:00Z"), resolveCity("london"));

    expect(planets.find(({ id }) => id === "mars")).toMatchObject({ period: "evening" });
  });

  test.each([
    ["2026-12-28", "saturn", "evening", "cet"],
    ["2026-12-28", "venus", "morning", "lib"],
    ["2026-11-23", "uranus", "allNight", "tau"],
  ])("planet_has_period_and_constellation %s %s", (date, id, period, constellation) => {
    const { planets } = getPlanetNight(new Date(`${date}T12:00:00Z`), resolveCity("taipei"));

    expect(planets.find((planet) => planet.id === id)).toMatchObject({ period, constellation });
  });
});

describe("看不到的原因", () => {
  test.each([
    // 金星上合前後
    ["taipei", "2027-08-10", "venus", "nearSun"],
    // 火星離太陽約 39 度，但天黑時只比地平線高約 4 度
    ["london", "2027-10-09", "mars", "tooLow"],
    // 水星離太陽約 19 度，天黑前已落下
    ["london", "2027-10-09", "mercury", "belowHorizon"],
    ["london", "2027-04-27", "neptune", "belowHorizon"],
    // 金星在天色夠暗後只有 4 分多鐘還在 10 度以上
    ["taipei", "2027-11-08", "venus", "tooBrief"],
  ] as const)("hidden_planet_has_reason %s %s %s %s", (cityId, date, id, reason) => {
    const city = resolveCity(cityId);
    const night = getPlanetNight(new Date(`${date}T12:00:00Z`), city);
    const samples = sampleDarkSky(id, night.sunset!, night.sunrise!, city);
    const highest = Math.max(...samples.map(({ altitude }) => altitude));
    const elongation = AngleFromSun(BODIES[id], new Date(samples[0].time));

    expect(night.planets.find((planet) => planet.id === id)).toMatchObject({
      isVisible: false,
      reason,
    });
    if (reason === "nearSun") {
      expect(elongation).toBeLessThan(16);
    } else {
      expect(elongation).toBeGreaterThan(16);
      expect(highest < 0).toBe(reason === "belowHorizon");
    }
  });

  test("hidden_planet_has_reason_without_darkness", () => {
    // 倫敦 6 月整夜沒有全暗：海王星離太陽 74 度，看不到只是因為天不夠暗；天王星則是離太陽太近
    const night = getPlanetNight(new Date("2027-06-11T12:00:00Z"), resolveCity("london"));

    expect(night.duskEnd).toBeNull();
    expect(night.darkStart).not.toBeNull();
    expect(night.planets.slice(-2)).toEqual([
      { id: "uranus", equipment: "binoculars", isVisible: false, reason: "nearSun" },
      { id: "neptune", equipment: "binoculars", isVisible: false, reason: "noDarkness" },
    ]);
  });
});
