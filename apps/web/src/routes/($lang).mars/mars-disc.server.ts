import { Body, GeoVector, Illumination, Vector } from "astronomy-engine";

import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import { getFacingPoint, getSubsolarPoint } from "@/lib/landings/subsolar.server";
import type { GeoPoint } from "@/lib/webgl/globe-view";

import { getNearestRegion, type MarsRegion } from "./mars-regions";

/** 從地球看到的火星 */
export interface MarsDisc {
  // 正對地球與太陽的地點
  earth: GeoPoint;
  sun: GeoPoint;
  // 最靠近正中央的地方
  region: MarsRegion;
  // 照得到陽光的比例（0–1）
  litFraction: number;
}

export function getMarsDisc(date: Date): MarsDisc {
  const { x, y, z, t } = GeoVector(Body.Mars, date, true);
  const toEarth = new Vector(-x, -y, -z, t);
  // 看到的是光離開火星時的樣子，火星這段時間轉了 1 到 5 度
  const lightTime = (toEarth.Length() * KM_PER_AU) / SPEED_OF_LIGHT_KM_S;
  const emitted = new Date(date.getTime() - lightTime * 1000);
  const earth = getFacingPoint("mars", toEarth, emitted);

  return {
    earth,
    sun: getSubsolarPoint("mars", emitted),
    region: getNearestRegion(earth),
    litFraction: Illumination(Body.Mars, date).phase_fraction,
  };
}
