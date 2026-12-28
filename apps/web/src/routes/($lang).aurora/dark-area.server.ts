import { Body, Equator, Observer, SiderealTime } from "astronomy-engine";

import { type Hemisphere, projectToPolarMap } from "@/lib/aurora/polar-map";

const RADIANS = Math.PI / 180;
// 太陽低於地平線 12 度以上算天黑，與各地點的夜晚相同；這個範圍是以反日點為中心、半徑 78 度的圓
const RADIUS = 78 * RADIANS;
// 沿圓周的取樣間隔（度），要能整除 180，才會取到離極點最近與最遠的點
const STEP = 5;
// 涵蓋整張地圖的方框；投影後離原點最遠的是對側的極點，距離 1800
const OUTSIDE = "M-2000 -2000L2000 -2000L2000 2000L-2000 2000Z";

/** 天已經黑的範圍，為極區地圖座標中的 SVG 路徑，要以 evenodd 填色 */
export function getDarkArea(date: Date, hemisphere: Hemisphere): string {
  const { ra, dec } = Equator(Body.Sun, date, new Observer(0, 0, 0), true, true);
  const latitude = -dec * RADIANS;
  const longitude = ((ra - SiderealTime(date)) * 15 + 180) * RADIANS;

  const points = Array.from({ length: 360 / STEP }, (_, index) => {
    const bearing = index * STEP * RADIANS;
    const sinLatitude =
      Math.sin(latitude) * Math.cos(RADIUS) +
      Math.cos(latitude) * Math.sin(RADIUS) * Math.cos(bearing);
    const offset = Math.atan2(
      Math.sin(bearing) * Math.sin(RADIUS) * Math.cos(latitude),
      Math.cos(RADIUS) - Math.sin(latitude) * sinLatitude,
    );
    const { x, y } = projectToPolarMap(
      { latitude: Math.asin(sinLatitude) / RADIANS, longitude: (longitude + offset) / RADIANS },
      hemisphere,
    );
    return `${Math.round(x)} ${Math.round(y)}`;
  });

  // 範圍包含對側的極點時，投影後是圓周的外面
  const sign = hemisphere === "north" ? 1 : -1;
  const hasOppositePole = Math.PI / 2 + sign * latitude < RADIUS;
  return `M${points.join("L")}Z${hasOppositePole ? OUTSIDE : ""}`;
}
