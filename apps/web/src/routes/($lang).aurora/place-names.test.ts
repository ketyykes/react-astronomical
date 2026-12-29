import { expect, test } from "vite-plus/test";

import { AURORA_PLACES } from "@/lib/aurora/places";
import { POLAR_MAP_RADIUS, projectToPolarMap } from "@/lib/aurora/polar-map";
import resources from "@/locales/all.server";

import { getNameBox, isMarkerCovered, placeNames } from "./place-names";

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
      const boxes = names.map((name) => getNameBox(name, name));
      for (const [index, box] of boxes.entries()) {
        expect(box.left, message).toBeGreaterThanOrEqual(-POLAR_MAP_RADIUS);
        expect(box.right, message).toBeLessThanOrEqual(POLAR_MAP_RADIUS);
        // 名稱畫在標記上面，不能蓋住任何一個圓點
        const covered = markers.filter((marker) => isMarkerCovered(box, marker));
        expect(
          covered.map(({ name }) => name),
          `${message}：${names[index].name}`,
        ).toEqual([]);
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
