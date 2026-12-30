import { Libration } from "astronomy-engine";

import { CRATERS, type CraterId, type SeaId, SEAS } from "./moon-features";

const DEGREE = Math.PI / 180;
// 太陽在這個仰角範圍時，坑緣的影子長，圖上也看得出在明暗交界線旁
const LOW_SUN = { min: 1, max: 15 };

/** 某個時刻的月面 */
export interface MoonSurface {
  // 太陽直射點的月面經度，0 至 360 度；0 是滿月，太陽在地球的正後方
  sunLongitude: number;
  // 中心照到太陽的月海
  litSeas: SeaId[];
  // 太陽很低、剛好在明暗交界線亮的那一側的隕石坑
  shadowedCraters: CraterId[];
}

/** phaseAngle 是那一刻月球與太陽的黃經差。直射點的緯度最多 1.6 度，視為 0 */
export function getMoonSurface(time: Date, phaseAngle: number): MoonSurface {
  const sunLongitude = (Libration(time).elon + 180 - phaseAngle + 360) % 360;

  const getSunAltitude = ({ latitude, longitude }: { latitude: number; longitude: number }) =>
    Math.asin(Math.cos(latitude * DEGREE) * Math.cos((longitude - sunLongitude) * DEGREE)) / DEGREE;

  return {
    sunLongitude,
    litSeas: (Object.keys(SEAS) as SeaId[]).filter((id) => getSunAltitude(SEAS[id]) > 0),
    shadowedCraters: (Object.keys(CRATERS) as CraterId[]).filter((id) => {
      const altitude = getSunAltitude(CRATERS[id]);
      return altitude >= LOW_SUN.min && altitude <= LOW_SUN.max;
    }),
  };
}
