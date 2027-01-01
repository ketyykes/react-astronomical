// 由 scripts/generate-constellation-depth.ts 產生；恆星取自 HYG 4.1 恆星目錄
// （https://github.com/astronexus/HYG-Database），經過挑選並換算單位，沿用 CC BY-SA 4.0
// （https://creativecommons.org/licenses/by-sa/4.0/）授權
import depthData from "@/lib/astronomy/constellation-depth.json";
import type { Constellation } from "@/lib/astronomy/constellations.server";

import type { DepthFigure, DepthStar, Vector3 } from "./depth/depth-scene";

// 超過這個距離（300 秒差距）就量不準，和亮星清單的標準相同
export const RELIABLE_LIGHT_YEARS = 978;
const DEGREE = Math.PI / 180;

/** 星座的每顆星在哪裡、多遠；names 是亮星的名稱，順序和星座的 stars 相同 */
export function getConstellationDepth(
  { id, stars: brightStars }: Constellation,
  names: string[],
): DepthFigure {
  const data = depthData.find((constellation) => constellation.id === id)!;
  const rows = data.stars.map((row) => row.split(" ").map(Number));
  const directions = rows.map(([rightAscension, declination]): Vector3 => {
    const radius = Math.cos(declination * DEGREE);
    return [
      radius * Math.cos(rightAscension * DEGREE),
      radius * Math.sin(rightAscension * DEGREE),
      Math.sin(declination * DEGREE),
    ];
  });
  // 星座的中間：各顆星方向的平均
  const [x, y, z] = [0, 1, 2].map((axis) =>
    directions.reduce((sum, direction) => sum + direction[axis], 0),
  );
  const middleRa = Math.atan2(y, x);
  const middleDec = Math.atan2(z, Math.hypot(x, y));

  const stars = rows.map(
    ([rightAscension, declination, lightYears, magnitude, color]): DepthStar => {
      const turn = rightAscension * DEGREE - middleRa;
      const dec = declination * DEGREE;
      const isBeyond = lightYears > RELIABLE_LIGHT_YEARS;
      const distance = isBeyond ? RELIABLE_LIGHT_YEARS : lightYears;
      const level = Math.cos(dec) * Math.cos(turn);
      const index = brightStars.findIndex(
        (star) => star.rightAscension === rightAscension && star.declination === declination,
      );
      return {
        position: [
          // 面向天空時，東在左邊
          -Math.cos(dec) * Math.sin(turn),
          Math.sin(dec) * Math.cos(middleDec) - level * Math.sin(middleDec),
          Math.sin(dec) * Math.sin(middleDec) + level * Math.cos(middleDec),
        ].map((value) => Number((value * distance).toPrecision(3))) as Vector3,
        magnitude,
        color,
        isBeyond,
        name: index === -1 ? null : names[index],
      };
    },
  );

  return {
    stars,
    lines: data.lines.map((line) => line.split(" ").map(Number)),
    reach: Math.max(...stars.map(({ position }) => Math.hypot(...position))),
  };
}
