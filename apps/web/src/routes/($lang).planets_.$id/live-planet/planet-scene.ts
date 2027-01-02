import type { Vector3 } from "@/lib/webgl/planet-axes";

import type { Figure } from "../planet-details.server";

const RADIANS = Math.PI / 180;

/** 繞著看的角度（弧度），見 useTurnDrag */
export interface Turn {
  yaw: number;
  pitch: number;
}

/** 從行星看太陽的方向，由照亮的比例與亮的一側算出 */
export function getSunDirection({
  sunAngle,
  illumination,
}: Pick<Figure, "sunAngle" | "illumination">): Vector3 {
  const toward = 2 * illumination - 1;
  const across = Math.sqrt(Math.max(0, 1 - toward * toward));
  return [Math.sin(sunAngle * RADIANS) * across, Math.cos(sunAngle * RADIANS) * across, toward];
}

/** 繞著看的時候，行星與陽光一起轉動 */
export function turnVector([x, y, z]: Vector3, { yaw, pitch }: Turn): Vector3 {
  const across = x * Math.cos(yaw) - z * Math.sin(yaw);
  const depth = x * Math.sin(yaw) + z * Math.cos(yaw);
  return [
    across,
    y * Math.cos(pitch) - depth * Math.sin(pitch),
    y * Math.sin(pitch) + depth * Math.cos(pitch),
  ];
}
