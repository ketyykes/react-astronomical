import { Libration } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import {
  type EclipseSimulation,
  getEclipseSimulation,
} from "@/lib/astronomy/eclipse-simulation.server";
import { findEclipse, getAllEclipses } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";

function findOrThrow(slug: string) {
  const eclipse = findEclipse(slug);
  if (!eclipse) throw new Error(`找不到 ${slug}`);
  return eclipse;
}

function getSimulation(slug: string, cityId: string): EclipseSimulation {
  const simulation = getEclipseSimulation(findOrThrow(slug), resolveCity(cityId));
  if (!simulation) throw new Error(`${slug} 沒有模擬`);
  return simulation;
}

function getEventFrame({ events, frames }: EclipseSimulation, key: string) {
  const event = events.find((item) => item.key === key);
  if (!event) throw new Error(`沒有 ${key}`);
  return frames[event.index];
}

function getDistance({ x, y }: { x: number; y: number }) {
  return Math.hypot(x, y);
}

describe("食相模擬影格", () => {
  test("simulation_frames_follow_city_view", () => {
    const simulation = getSimulation("total-solar-eclipse-2027-08-02", "london");
    const { frames, peakIndex, coverRadius } = simulation;
    const maximum = Math.max(...frames.map(({ coverage }) => coverage));

    expect(simulation.viewpoint).toBe("city");
    expect(simulation.events.map(({ key }) => key)).toEqual(["partialBegin", "peak", "partialEnd"]);
    expect(frames[0].coverage).toBe(0);
    expect(frames.at(-1)?.coverage).toBe(0);
    // 目錄：倫敦 09:00:02Z 食甚，遮蔽 0.4178
    expect(frames[peakIndex]).toMatchObject({ time: "2027-08-02T09:00:02Z", coverage: maximum });
    expect(maximum).toBeCloseTo(0.4178, 3);
    // 初虧與復圓時兩圓外切
    for (const key of ["partialBegin", "partialEnd"]) {
      expect(getDistance(getEventFrame(simulation, key))).toBeCloseTo(1 + coverRadius, 1);
    }
    // 倫敦上午太陽在東南方，月球由右上方移入、左下方移出
    expect(frames[0].x).toBeGreaterThan(0);
    expect(frames.at(-1)?.x).toBeLessThan(0);
  });

  test("simulation_falls_back_to_greatest_eclipse", () => {
    const simulation = getSimulation("total-solar-eclipse-2027-08-02", "taipei");
    const { frames, peakIndex } = simulation;

    expect(simulation.viewpoint).toBe("greatest");
    expect(simulation.location).toEqual({ latitude: 25.49, longitude: 33.19 });
    expect(simulation.coverRadius).toBeGreaterThan(1);
    expect(frames[peakIndex]).toMatchObject({ time: "2027-08-02T10:06:35Z", coverage: 1 });
    expect(getDistance(frames[peakIndex])).toBeLessThan(0.01);
    expect(simulation.events.map(({ key }) => key)).toEqual([
      "partialBegin",
      "totalBegin",
      "peak",
      "totalEnd",
      "partialEnd",
    ]);
    expect(getEventFrame(simulation, "totalBegin").coverage).toBe(1);
    expect(getEventFrame(simulation, "totalEnd").coverage).toBe(1);
  });

  test("simulation_annular_eclipse_never_covers_sun", () => {
    const { frames, peakIndex, coverRadius } = getSimulation(
      "annular-solar-eclipse-2027-02-06",
      "taipei",
    );

    expect(coverRadius).toBeLessThan(1);
    expect(frames[peakIndex].coverage).toBeCloseTo(0.8615, 3);
  });

  test("simulation_lunar_totality_is_fully_covered", () => {
    const simulation = getSimulation("total-lunar-eclipse-2028-12-31", "taipei");
    const { events, frames, coverRadius, peakIndex } = simulation;
    const [begin, , end] = events.slice(1, 4).map(({ index }) => index);

    expect(simulation.viewpoint).toBe("city");
    expect(simulation.penumbraRadius).toBeGreaterThan(coverRadius);
    expect(events.map(({ key }) => key)).toEqual([
      "partialBegin",
      "totalBegin",
      "peak",
      "totalEnd",
      "partialEnd",
    ]);
    expect(peakIndex).toBe(events[2].index);
    for (const frame of frames.slice(begin, end + 1)) {
      expect(frame.coverage).toBe(1);
    }
    expect(frames[begin - 1].coverage).toBeLessThan(1);
    expect(frames[end + 1].coverage).toBeLessThan(1);
    // 初虧、復圓外切，食既、生光內切
    expect(getDistance(getEventFrame(simulation, "partialBegin"))).toBeCloseTo(coverRadius + 1, 1);
    expect(getDistance(getEventFrame(simulation, "partialEnd"))).toBeCloseTo(coverRadius + 1, 1);
    expect(getDistance(getEventFrame(simulation, "totalBegin"))).toBeCloseTo(coverRadius - 1, 1);
    expect(getDistance(getEventFrame(simulation, "totalEnd"))).toBeCloseTo(coverRadius - 1, 1);
  });

  test("simulation_lunar_falls_back_to_place_with_high_moon", () => {
    const { viewpoint, frames, peakIndex } = getSimulation(
      "total-lunar-eclipse-2029-06-26",
      "taipei",
    );

    expect(viewpoint).toBe("greatest");
    expect(Math.abs(frames[peakIndex].altitude - 60)).toBeLessThan(1);
    expect(frames.every(({ altitude }) => altitude > 0)).toBe(true);
  });

  test("simulation_penumbral_eclipse_uses_penumbral_contacts", () => {
    const simulation = getSimulation("penumbral-lunar-eclipse-2027-02-20", "taipei");

    expect(simulation.events.map(({ key }) => key)).toEqual([
      "penumbralBegin",
      "peak",
      "penumbralEnd",
    ]);
    expect(simulation.frames.every(({ coverage }) => coverage === 0)).toBe(true);
  });

  test("simulation_peak_uses_sunset_when_local_maximum_is_below_horizon", () => {
    // 新加坡 2027-08-02 日落時仍未到食甚
    const eclipse = findOrThrow("total-solar-eclipse-2027-08-02");
    const { frames, peakIndex, events } = getSimulation(eclipse.slug, "singapore");

    expect(frames[peakIndex].time).toBe(eclipse.cities.singapore?.visibleEnd);
    expect(frames[peakIndex].altitude).toBe(0);
    expect(frames.at(-1)?.altitude).toBeLessThan(0);
    expect(events.map(({ key }) => key)).toEqual(["partialBegin", "partialEnd"]);
  });

  test("simulation_is_null_without_greatest_location", () => {
    const eclipse = findOrThrow("partial-solar-eclipse-2029-06-12");

    expect(getEclipseSimulation(eclipse, resolveCity("taipei"))).toBeNull();
  });

  test("simulation_orients_sun_and_moon", () => {
    const { moon, sun, frames, peakIndex } = getSimulation(
      "total-solar-eclipse-2027-08-02",
      "taipei",
    );
    const { elat, elon } = Libration(new Date("2027-08-02T10:06:35Z"));

    // 觀測地點和地心看到的月面正中央，相差不超過 1 度
    expect(Math.abs(moon.latitude - elat)).toBeLessThan(1.05);
    expect(Math.abs(moon.longitude - elon)).toBeLessThan(1.05);
    // 8 月初太陽北極往東偏約 11 度；天球的東在畫面左側，順時針為負
    expect(sun!.tilt).toBeGreaterThan(-12);
    expect(sun!.tilt).toBeLessThan(-10);
    // 正午前後在天頂附近，北方轉得很快
    expect(frames[0].north).not.toBe(frames[peakIndex].north);
  });

  test("simulation_orientation_matches_position_and_parallactic_angles", () => {
    // 由赤經赤緯、自轉軸方位角與視差角另外算出的值（度，順時針為正）
    const solar = getSimulation("total-solar-eclipse-2027-08-02", "london");
    expect(Math.abs(solar.frames[solar.peakIndex].north + 36.4)).toBeLessThan(0.5);
    expect(Math.abs(solar.moon.tilt + 13.9)).toBeLessThan(0.5);
    expect(Math.abs(solar.sun!.tilt + 11.1)).toBeLessThan(0.5);
    const lunar = getSimulation("total-lunar-eclipse-2028-12-31", "taipei");
    expect(Math.abs(lunar.frames[lunar.peakIndex].north - 79.4)).toBeLessThan(0.5);
    expect(Math.abs(lunar.moon.tilt + 2.8)).toBeLessThan(0.5);
  });

  test("simulation_north_is_up_when_body_is_due_south", () => {
    // 台北看不到，改用月亮在正南方的地點，北方就在上方
    const { frames, peakIndex } = getSimulation("total-lunar-eclipse-2029-06-26", "taipei");
    expect(Math.abs(frames[peakIndex].north)).toBeLessThan(1);
  });

  test("simulation_stays_small_and_ordered_for_every_eclipse", () => {
    for (const eclipse of getAllEclipses()) {
      // 台北與倫敦分別涵蓋兩個半球，看不到時即為食甚地點
      for (const city of [resolveCity("taipei"), resolveCity("london")]) {
        const simulation = getEclipseSimulation(eclipse, city);
        if (!simulation) continue;
        const { frames, peakIndex } = simulation;
        const times = frames.map(({ time }) => Date.parse(time));

        expect(JSON.stringify(simulation).length).toBeLessThan(10_240);
        expect(frames.length).toBeGreaterThan(80);
        expect(peakIndex).toBeGreaterThan(0);
        expect(times.every((time, index) => index === 0 || time > times[index - 1])).toBe(true);
      }
    }
  });
});
