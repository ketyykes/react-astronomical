import type { GeoPoint, IssTrack } from "@/lib/astronomy/iss-track";
import { getDirection, project } from "@/lib/webgl/globe-view";

const EARTH_RADIUS_KM = 6371;

// 鏡頭在太空站東邊這麼多度，飛行的前方留多一點空間
const LEAD_DEGREES = 20;
// 鏡頭的緯度是太空站的幾倍；愈小，太空站愈靠近上下緣，看得出離地多高
const LATITUDE_RATIO = 0.35;

// 每個點依序是位置（地球半徑為 1，x 軸通過經度 0 度、z 軸通過北極）、軌跡開始後的分鐘數、是否受陽光照射
export const VERTEX_SIZE = 5;

/** 跟著太空站的視角：畫面正中央的地點，北方朝上 */
export function getFollowView({ latitude, longitude }: GeoPoint): GeoPoint {
  return { latitude: latitude * LATITUDE_RATIO, longitude: longitude + LEAD_DEGREES };
}

const getScale = (altitudeKm: number) => 1 + altitudeKm / EARTH_RADIUS_KM;

/** 離地 altitudeKm 的位置在畫面上的哪裡，以地球半徑為 1、右方與上方為正；isHidden 是被地球擋住 */
export function projectOrbit(point: GeoPoint, altitudeKm: number, center: GeoPoint) {
  const scale = getScale(altitudeKm);
  const { x, y, depth } = project(point, center);
  return {
    x: x * scale,
    y: y * scale,
    isHidden: depth < 0 && Math.hypot(x, y) * scale < 1,
  };
}

/** 太空站的名稱平常在上方、城市的在下方；太空站緊貼在城市下方時會疊在一起，兩者要對調。單位是像素，y 往下為正 */
export function isLabelCrossed(
  station: { x: number; y: number },
  city: { x: number; y: number },
): boolean {
  const below = station.y - city.y;
  return below > 0 && below < 70 && Math.abs(station.x - city.x) < 140;
}

/** 畫軌道線用的頂點 */
export function getOrbitLine({
  latitudes,
  longitudes,
  altitudesKm,
  sunlit,
}: IssTrack): Float32Array {
  return new Float32Array(
    latitudes.flatMap((latitude, index) => {
      const scale = getScale(altitudesKm[index]);
      const direction = getDirection({ latitude, longitude: longitudes[index] });
      return [...direction.map((value) => value * scale), index, sunlit[index]];
    }),
  );
}
