import { describe, expect, test } from "vite-plus/test";

import { CITIES, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

describe("觀測城市", () => {
  test("every_city_has_valid_coordinates_time_zone_and_names", () => {
    expect(new Set(CITIES.map((city) => city.id)).size).toBe(CITIES.length);

    for (const city of CITIES) {
      expect(Math.abs(city.latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(city.longitude)).toBeLessThanOrEqual(180);
      expect(() => new Intl.DateTimeFormat("en", { timeZone: city.timeZone })).not.toThrow();
      for (const locale of Object.values(resources)) {
        expect(locale.cities[city.id]).toBeTruthy();
      }
    }
  });

  test("resolve_city_returns_matching_city", () => {
    expect(resolveCity("tokyo").timeZone).toBe("Asia/Tokyo");
  });

  test("resolve_city_falls_back_to_taipei", () => {
    for (const id of [null, "", "atlantis", "constructor"]) {
      expect(resolveCity(id).id).toBe("taipei");
    }
  });
});
