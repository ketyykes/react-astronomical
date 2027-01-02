import type { PlanetId } from "@/lib/astronomy/planets.server";
import { getTelescopeView } from "@/lib/astronomy/telescope-view.server";
import type { City } from "@/lib/cities";

import {
  LOOK_DAYS,
  LOOK_STEPS,
  type PackedLook,
  PLANET_IDS,
  type PlanetLooks,
} from "./planet-looks";

const RADIANS = Math.PI / 180;
const DAY = 86_400_000;

const round = (value: number, digits: number) => Number(value.toFixed(digits));

function getPackedLook(id: PlanetId, date: Date, city: City): PackedLook {
  const view = getTelescopeView(id, date, city);
  // 角度原本以當地的正上方為準，改以天球的北方為準，和地點與時刻無關
  const sunAngle = (view.sunAngle - view.celestialNorthAngle) * RADIANS;
  const toward = 2 * view.illumination - 1;
  const across = Math.sqrt(1 - toward * toward);
  return [
    round(view.diameter, 2),
    round(Math.sin(sunAngle) * across, 3),
    round(Math.cos(sunAngle) * across, 3),
    round(toward, 3),
    // 取 −180 到 180 度；天王星最多到 ±106 度，都不會跨過正下方，前後兩次才不會差一圈
    round(((view.axisAngle - view.celestialNorthAngle + 540) % 360) - 180, 1),
    round(view.axisTilt, 1),
  ];
}

/** 由 start 起一年，七顆行星從地球看過去的樣子 */
export function getPlanetLooks(start: Date, city: City): PlanetLooks {
  const entries = PLANET_IDS.map((id) => {
    const step = LOOK_STEPS[id];
    // 頭尾各多算一次，內插時才有前後兩次
    const rows = Array.from({ length: LOOK_DAYS / step + 3 }, (_, index) =>
      getPackedLook(id, new Date(start.getTime() + (index - 1) * step * DAY), city),
    );
    return [id, rows];
  });
  return Object.fromEntries(entries) as PlanetLooks;
}
