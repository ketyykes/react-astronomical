import { expect, test } from "vite-plus/test";

import resources from "@/locales/all.server";

import { getNameBox, placeNames } from "./place-names";
import { AURORA_PLACES } from "./places";
import { POLAR_MAP_RADIUS, projectToPolarMap } from "./polar-map";

test("map_names_do_not_overlap", () => {
  for (const locale of ["zh-TW", "en"] as const) {
    const texts = resources[locale].aurora.places;
    for (const selected of AURORA_PLACES) {
      const isNorth = selected.latitude > 0;
      const markers = AURORA_PLACES.filter(({ latitude }) => latitude > 0 === isNorth).map(
        (place) => ({
          id: place.id,
          name: texts[place.id],
          ...projectToPolarMap(place, isNorth ? "north" : "south"),
        }),
      );
      const order = [
        selected.id,
        ...markers.map(({ id }) => id).filter((id) => id !== selected.id),
      ];
      const names = placeNames(markers, order);
      const message = `${locale} ${selected.id}`;

      // 所選的地點一定有名稱，也不超出地圖
      expect(names[0].id, message).toBe(selected.id);
      const boxes = names.map((name) => getNameBox(name, name.side));
      for (const [index, box] of boxes.entries()) {
        expect(box.left, message).toBeGreaterThanOrEqual(-POLAR_MAP_RADIUS);
        expect(box.right, message).toBeLessThanOrEqual(POLAR_MAP_RADIUS);
        for (const other of boxes.slice(index + 1)) {
          const isOverlapping =
            box.left < other.right &&
            other.left < box.right &&
            box.top < other.bottom &&
            other.top < box.bottom;
          expect(isOverlapping, message).toBe(false);
        }
      }
    }
  }
});
