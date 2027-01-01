import { getSiderealAngle } from "@/lib/astronomy/iss-track";
import { getViewAxes, type ViewDirection } from "@/lib/live-sky/view-direction";
import { type GeoPoint, getAxes } from "@/lib/webgl/globe-view";

/** 鏡頭的三個方向換成赤道座標，依序排成 9 個數字：經度加上恆星時就是赤經 */
export function getSkyAxes(view: ViewDirection, place: GeoPoint, time: number): number[] {
  const local = getAxes({
    latitude: place.latitude,
    longitude: place.longitude + getSiderealAngle(time),
  });
  const basis = [local.right, local.up, local.toward];
  return getViewAxes(view).flatMap((vector) =>
    [0, 1, 2].map((axis) =>
      vector.reduce((sum, value, index) => sum + value * basis[index][axis], 0),
    ),
  );
}
