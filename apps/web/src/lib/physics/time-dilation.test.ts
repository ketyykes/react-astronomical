import { describe, expect, test } from "vite-plus/test";

import { getGravityFactor, getLorentzFactor, getTrip, parseDilationParams } from "./time-dilation";

const DEFAULTS = { mode: "speed", beta: 0.9, trip: "proxima-centauri", radius: 1.5 };
const parse = (query: string) => parseDilationParams(new URLSearchParams(query));

describe("time dilation", () => {
  test("lorentz_factor_at_99_percent", () => {
    expect(getLorentzFactor(0.99)).toBeCloseTo(7.09, 2);
  });

  test("trip_to_proxima_centauri", () => {
    const trip = getTrip(4.2465, 0.9);
    expect(trip.earthYears).toBeCloseTo(4.7, 1);
    expect(trip.travelerYears).toBeCloseTo(2.1, 1);
  });

  test("trip_at_zero_speed_never_arrives", () => {
    expect(getTrip(4.2465, 0)).toEqual({ earthYears: Infinity, travelerYears: Infinity });
  });

  test("gravity_factor_at_one_and_half_radii", () => {
    expect(getGravityFactor(1.5)).toBeCloseTo(1.732, 3);
  });

  test("parses_valid_dilation_params", () => {
    expect(parse("mode=gravity&beta=0&trip=andromeda&radius=100")).toEqual({
      mode: "gravity",
      beta: 0,
      trip: "andromeda",
      radius: 100,
    });
    expect(parse("beta=0.999999&radius=1.0001")).toEqual({
      ...DEFAULTS,
      beta: 0.999999,
      radius: 1.0001,
    });
  });

  test("rounds_beta_to_eight_decimals", () => {
    expect(parse("beta=0.1234567891").beta).toBe(0.12345679);
    for (const beta of ["1e-9", "1e-300", "1e-310"]) {
      expect(parse(`beta=${beta}`).beta, beta).toBe(0);
    }
  });

  test("uses_defaults_for_invalid_dilation_params", () => {
    const queries = [
      "",
      "beta=2",
      "beta=-1",
      "beta=1",
      "beta=abc",
      "beta=",
      "beta=%20",
      "beta=Infinity",
      "radius=1",
      "radius=0",
      "radius=101",
      "radius=",
      "radius=Infinity",
      "mode=x",
      "trip=mars",
      "trip=",
    ];
    for (const query of queries) {
      expect(parse(query), query).toEqual(DEFAULTS);
    }
  });
});
