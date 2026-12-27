import type { TFunction } from "i18next";

import { getDirectionKey } from "@/lib/direction";

// 仰角高於此值（度）時方位已難以分辨，改說在頭頂
const OVERHEAD_ALTITUDE = 80;

export type PlanetsText = TFunction<["planets", "common", "cities"]>;

/** 往哪裡看，例如「在南方、仰角約 52 度」 */
export function getPositionText(
  t: PlanetsText,
  { azimuth, altitude }: { azimuth: number; altitude: number },
): string {
  return t(altitude >= OVERHEAD_ALTITUDE ? "position.overhead" : "position.direction", {
    direction: t(`common:directions.${getDirectionKey(azimuth)}`),
    altitude: Math.round(altitude),
  });
}
