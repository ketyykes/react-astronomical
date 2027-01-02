import { expect, test } from "vite-plus/test";

import { getMilkyWayNights, YEAR_NIGHTS } from "@/lib/astronomy/milky-way";
import { CITIES, resolveCity } from "@/lib/cities";
import { placeDirection } from "@/lib/live-sky/view-direction";

import { FOCAL, getHorizon, getShownSky, getStartView } from "./milky-way-scene";

const getNights = (city: string) => getMilkyWayNights("2027-01-01", YEAR_NIGHTS, resolveCity(city));

test("hidden_nights_show_the_next_visible_night", () => {
  const nights = getNights("taipei");
  const next = nights.findIndex(({ reason }) => !reason);
  // 1 月 1 日看不到，改畫之後最近看得到的一晚
  expect(nights[0].best).toBeNull();
  expect(getShownSky(nights, 0)).toMatchObject({ kind: "later", date: nights[next].date });
  // 最後一晚之後沒有了，往前找
  const last = nights.filter(({ reason }) => !reason).at(-1)!;
  expect(getShownSky(nights, nights.length - 1)).toMatchObject({
    kind: "earlier",
    date: last.date,
  });
  expect(getShownSky(getNights("london"), 0)).toMatchObject({ kind: "low", core: null });

  const july = nights.findIndex(({ date }) => date === "2027-07-02");
  const { best } = nights[july];
  expect(getShownSky(nights, july)).toEqual({
    date: "2027-07-02",
    time: best!.time,
    core: { altitude: best!.altitude, azimuth: best!.azimuth },
    kind: "visible",
  });
});

test("moonlit_nights_are_shown_but_marked", () => {
  const nights = getNights("taipei");
  const moonlit = nights.findIndex(({ reason }) => reason === "moon");
  expect(getShownSky(nights, moonlit)).toMatchObject({
    date: nights[moonlit].date,
    kind: "moonlit",
  });
});

test("core_starts_inside_the_picture_above_the_ground", () => {
  for (const city of CITIES) {
    const nights = getNights(city.id);
    for (let index = 0; index < nights.length; index += 20) {
      const shown = getShownSky(nights, index);
      const view = getStartView(shown, city.latitude);
      if (!shown.core) continue;
      const place = placeDirection(view, shown.core, FOCAL)!;
      expect(Math.abs(place.x), city.id).toBeLessThan(0.01);
      expect(Math.abs(place.y), city.id).toBeLessThan(32);
      expect(place.y, city.id).toBeLessThan(getHorizon(view));
    }
  }
});

test("turning_right_moves_the_core_left", () => {
  const core = { azimuth: 180, altitude: 30 };
  expect(placeDirection({ azimuth: 190, altitude: 30 }, core, FOCAL)!.x).toBeLessThan(-10);
  expect(placeDirection({ azimuth: 180, altitude: 40 }, core, FOCAL)!.y).toBeGreaterThan(10);
  expect(placeDirection({ azimuth: 0, altitude: 30 }, core, FOCAL)).toBeNull();
});
