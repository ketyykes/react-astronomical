import {
  Body,
  GeoVector,
  Illumination,
  MakeTime,
  Observer,
  Rotation_EQJ_HOR,
  type RotationMatrix,
} from "astronomy-engine";

import { getMoonPhase } from "@/lib/astronomy/moon-times.server";
import { PLANETS, type SkyBody, type SkyFrame } from "@/lib/astronomy/sky-frame";
import type { SkyRotation } from "@/lib/astronomy/sky-geometry";
import type { City } from "@/lib/cities";

// 一天裡取樣幾次。月亮走得快，每 6 小時一次；其他天體一天移動不到 2 度
const SAMPLES: Record<SkyBody, { body: Body; count: number }> = {
  sun: { body: Body.Sun, count: 3 },
  moon: { body: Body.Moon, count: 5 },
  mercury: { body: Body.Mercury, count: 3 },
  venus: { body: Body.Venus, count: 3 },
  mars: { body: Body.Mars, count: 3 },
  jupiter: { body: Body.Jupiter, count: 3 },
  saturn: { body: Body.Saturn, count: 3 },
};

// 縮短傳給瀏覽器的數字；相當於 0.0001 度以內
const round = (value: number) => Number(value.toPrecision(8));

/** Astronomy Engine 的矩陣依行排列，換成依列排列 */
export function toRowMajor({ rot }: RotationMatrix): SkyRotation {
  return [0, 1, 2].flatMap((row) => [0, 1, 2].map((column) => rot[column][row]));
}

/** 某個城市從 start 到 end（毫秒，相差約一天）的天空 */
export function createSkyFrame(start: number, end: number, city: City): SkyFrame {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const bodies = Object.fromEntries(
    Object.entries(SAMPLES).map(([id, { body, count }]) => [
      id,
      Array.from({ length: count }, (_, index) => {
        const time = new Date(start + ((end - start) * index) / (count - 1));
        const { x, y, z } = GeoVector(body, time, true);
        return { x: round(x), y: round(y), z: round(z) };
      }),
    ]),
  ) as SkyFrame["bodies"];

  const magnitudes = Object.fromEntries(
    PLANETS.map((id) => [
      id,
      [start, end].map((time) => round(Illumination(SAMPLES[id].body, new Date(time)).mag)),
    ]),
  ) as SkyFrame["magnitudes"];

  const [phaseStart, phaseEnd] = [start, end].map((time) => getMoonPhase(time).phaseAngle);
  return {
    latitude: city.latitude,
    start,
    end,
    moonPhase: [round(phaseStart), round(phaseEnd < phaseStart ? phaseEnd + 360 : phaseEnd)],
    rotation: toRowMajor(Rotation_EQJ_HOR(MakeTime(new Date(start)), observer)),
    bodies,
    magnitudes,
  };
}
