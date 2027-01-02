import { Body, GeoVector, RotationAxis, Vector } from "astronomy-engine";

import { getFacingPoint, getSubsolarPoint } from "@/lib/landings/subsolar.server";

import { LUNAR_DAY_DAYS, type LunarDay } from "./stand-scene";

const DAY = 86_400_000;
const EARTH_RADIUS_AU = 6378.137 / 149_597_870.7;
const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;

/** 從 now 起一個月球日，地球與太陽正對著月面的哪裡；每天一點 */
export function getLunarDay(now: Date): LunarDay {
  const { ra, dec, spin } = RotationAxis(Body.Moon, now);
  const next = RotationAxis(Body.Moon, new Date(now.getTime() + DAY * LUNAR_DAY_DAYS));
  return {
    start: now.getTime(),
    pole: [round(ra * 15, 3), round(dec, 3)],
    spin: round(spin % 360, 3),
    spinRate: (next.spin - spin) / LUNAR_DAY_DAYS,
    points: Array.from({ length: Math.ceil(LUNAR_DAY_DAYS) + 1 }, (_, index) => {
      const date = new Date(now.getTime() + index * DAY);
      const { x, y, z, t } = GeoVector(Body.Moon, date, false);
      const toEarth = new Vector(-x, -y, -z, t);
      const earth = getFacingPoint("moon", toEarth, date);
      const sun = getSubsolarPoint("moon", date);
      return [
        round(earth.latitude, 2),
        round(earth.longitude, 2),
        round(toEarth.Length() / EARTH_RADIUS_AU, 2),
        round(sun.latitude, 2),
        round(sun.longitude, 2),
      ];
    }),
  };
}
