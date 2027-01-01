import { useId } from "react";

import { PLANET_DISCS } from "@/components/planet-glyph";

import type { Figure } from "../planet-details.server";
import { STATIC_BODY } from "../static-body";

// 土星的赤道半徑畫多大；最外圈的環是它的 2.27 倍
export const SATURN_RADIUS = 38;
const FLATTENING = 0.09796;
// 各環的內緣與外緣，以赤道半徑為單位：C 環 74658–91975、B 環 91975–117507、A 環 122340–136780 公里，
// 赤道半徑 60268 公里，https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html
const RINGS = [
  { id: "c", inner: 1.239, outer: 1.526, className: "opacity-25" },
  { id: "b", inner: 1.526, outer: 1.95, className: "" },
  { id: "a", inner: 2.03, outer: 2.27, className: "opacity-75" },
];

/** 一圈的環；兩個橢圓之間用 evenodd 填色 */
function getRing(inner: number, outer: number, squash: number): string {
  return [outer, inner]
    .map((size) => {
      const radius = size * SATURN_RADIUS;
      return `M${-radius} 0a${radius} ${radius * squash} 0 1 0 ${radius * 2} 0a${radius} ${radius * squash} 0 1 0 ${-radius * 2} 0Z`;
    })
    .join("");
}

/** 土星與環，依環面的傾角畫出前後 */
export function SaturnDrawing({ figure: { axisAngle, axisTilt } }: { figure: Figure }) {
  const clipId = useId();
  const tilt = (axisTilt * Math.PI) / 180;
  const squash = Math.abs(Math.sin(tilt));
  // 從側面看，扁球的高度介於極半徑與赤道半徑之間
  const height = SATURN_RADIUS * Math.hypot((1 - FLATTENING) * Math.cos(tilt), Math.sin(tilt));
  // 北極朝地球時，靠近我們的半圈在下面
  const sweep = axisTilt > 0 ? 0 : 1;
  const rings = RINGS.map(({ id, inner, outer, className }) => (
    <path
      key={id}
      d={getRing(inner, outer, squash)}
      fillRule="evenodd"
      // 環很薄，接近側面時仍留一條看得見的細線
      strokeWidth="0.4"
      className={`fill-[oklch(0.62_0.08_75)] stroke-[oklch(0.62_0.08_75)] ${className}`}
    />
  ));

  return (
    <g transform={`rotate(${axisAngle})`} className={STATIC_BODY}>
      <clipPath id={clipId}>
        <path
          d={`M${-SATURN_RADIUS} 0A${SATURN_RADIUS} ${height} 0 0 ${sweep} ${SATURN_RADIUS} 0Z`}
        />
      </clipPath>
      {rings}
      <ellipse rx={SATURN_RADIUS} ry={height} className={PLANET_DISCS.saturn.className} />
      {/* 本體前面的那半圈 */}
      <g clipPath={`url(#${clipId})`}>{rings}</g>
    </g>
  );
}
