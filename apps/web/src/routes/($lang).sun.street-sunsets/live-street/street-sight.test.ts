import { expect, test } from "vite-plus/test";

import { getStreetSunsets } from "@/lib/astronomy/street-sunsets";
import { type DaySun, getDaySun, SUN_RADIUS } from "@/lib/live-sky/sun-light";

import { BLOCK_FLOATS, createStreet, EYE_HEIGHT, KIND, type Street3d } from "./street-blocks";
import { getOffset, getStreet, getStreetDays, type Street } from "./street-scene";
import { getSeen } from "./street-sight";

const MINUTE = 60_000;
const DEGREE = Math.PI / 180;

/** 逐一和畫出來的每棟建築物比對，太陽露出的比例 */
function getTrueSeen(sun: DaySun, street: Street, { blocks }: Street3d) {
  const boxes: number[][] = [];
  for (let index = 0; index < blocks.length; index += BLOCK_FLOATS) {
    if (blocks[index + 9] === KIND.building) boxes.push(Array.from(blocks.slice(index, index + 6)));
  }
  let seen = 0;
  const points = 24;
  for (let index = 0; index < points; index++) {
    const away = Math.sqrt((index + 0.5) / points) * SUN_RADIUS;
    const offset = (getOffset(sun, street) + away * Math.cos(index * 2.4)) * DEGREE;
    const altitude = (sun.altitude + away * Math.sin(index * 2.4) * sun.flatten) * DEGREE;
    const ray = [Math.sin(offset), Math.cos(offset), Math.tan(altitude)];
    const isHidden = boxes.some((box) => {
      let [enter, leave] = [0, Infinity];
      for (const axis of [0, 1, 2]) {
        const eye = axis === 2 ? EYE_HEIGHT : 0;
        const ends = [-0.5, 0.5].map(
          (half) => (box[axis] + half * box[axis + 3] - eye) / ray[axis],
        );
        enter = Math.max(enter, Math.min(...ends));
        leave = Math.min(leave, Math.max(...ends));
      }
      return enter < leave;
    });
    if (altitude > 0 && !isHidden) seen += 1 / points;
  }
  return seen;
}

test("sun_is_hidden_exactly_when_a_building_is_in_front", () => {
  for (const event of getStreetSunsets(2027)) {
    const street = getStreet(event.street);
    const shape = createStreet(street.latitude * 1000);
    for (const { kind, time } of getStreetDays(event)) {
      for (let minutes = -20; minutes <= 15; minutes += 5) {
        const sun = getDaySun(time + minutes * MINUTE, street);
        const gap = getSeen(sun, street, shape) - getTrueSeen(sun, street, shape);
        expect(Math.abs(gap), `${event.street} ${kind} ${minutes}`).toBeLessThan(0.15);
      }
    }
  }
});

test("sun_shines_on_the_three_days_and_hides_most_other_days", () => {
  let hidden = 0;
  let others = 0;
  for (const event of getStreetSunsets(2027)) {
    const street = getStreet(event.street);
    const shape = createStreet(street.latitude * 1000);
    for (const { kind, time } of getStreetDays(event)) {
      const seen = getSeen(getDaySun(time, street), street, shape);
      if (kind === "before" || kind === "after") {
        others++;
        if (seen < 0.1) hidden++;
      } else expect(seen, `${event.street} ${kind}`).toBeGreaterThan(0.9);
    }
  }
  expect(hidden / others).toBeGreaterThan(0.75);
});
