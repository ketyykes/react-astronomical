import { Body, HelioVector, RotationAxis } from "astronomy-engine";

import type { Vector } from "@/lib/live-surface/view";

import { type Sol, SOL } from "./sol-scene";

const DAY = 86_400_000;
const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;

/** now 前後各一個火星日，從火星看到的太陽與地球在哪個方向；與登陸地點無關 */
export function getSol(now: Date): Sol {
  const { ra, dec, spin } = RotationAxis(Body.Mars, now);
  const next = RotationAxis(Body.Mars, new Date(now.getTime() + DAY));
  const sides = [-SOL, SOL].map((offset) => {
    const date = new Date(now.getTime() + offset);
    const mars = HelioVector(Body.Mars, date);
    const earth = HelioVector(Body.Earth, date);
    return {
      sun: toUnit([-mars.x, -mars.y, -mars.z]),
      earth: toUnit([earth.x - mars.x, earth.y - mars.y, earth.z - mars.z]),
    };
  });
  return {
    now: now.getTime(),
    pole: [round(ra * 15, 3), round(dec, 3)],
    spin: round(spin % 360, 3),
    spinRate: round(next.spin - spin, 5),
    distance: round(HelioVector(Body.Mars, now).Length(), 3),
    sun: [sides[0].sun, sides[1].sun],
    earth: [sides[0].earth, sides[1].earth],
  };
}

function toUnit(vector: Vector): Vector {
  const length = Math.hypot(...vector);
  return vector.map((value) => round(value / length, 5)) as Vector;
}
