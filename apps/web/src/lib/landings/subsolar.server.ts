import { Body, HelioVector, RotationAxis } from "astronomy-engine";

import type { GeoPoint } from "@/lib/webgl/globe-view";

const RADIANS = Math.PI / 180;
const BODIES = { moon: Body.Moon, mars: Body.Mars };

export type GlobeBody = keyof typeof BODIES;

/** 太陽正好在頭頂的地點，北緯與東經為正；月球的經度以正面中央為 0 */
export function getSubsolarPoint(body: GlobeBody, date: Date): GeoPoint {
  const { ra, spin, north } = RotationAxis(BODIES[body], date);
  const position = HelioVector(BODIES[body], date);
  const distance = position.Length();
  const sun = [-position.x / distance, -position.y / distance, -position.z / distance];

  // 本初子午線由赤道的升交點（赤經為北極加 90 度）起算；另一軸在赤道上往東 90 度
  const node = [-Math.sin(ra * 15 * RADIANS), Math.cos(ra * 15 * RADIANS), 0];
  const east = [-north.z * node[1], north.z * node[0], north.x * node[1] - north.y * node[0]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const longitude = Math.atan2(dot(sun, east), dot(sun, node)) / RADIANS - spin;
  return {
    latitude: Math.asin(dot(sun, [north.x, north.y, north.z])) / RADIANS,
    longitude: longitude - 360 * Math.round(longitude / 360),
  };
}
