import type { TFunction } from "i18next";

import type { VisiblePlanetNight } from "@/lib/astronomy/planets.server";
import { getDirectionKey } from "@/lib/direction";
import { getLocalDate } from "@/lib/format-time";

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

export type PlanetGroup = VisiblePlanetNight["period"] | "lateNight";

/** 清晨看得到、但半夜前就升得夠高的另成一組，才不會讓人以為要等到清晨；nightDate 是那一晚開始的日期 */
export function getPlanetGroup(
  { period, start }: VisiblePlanetNight,
  nightDate: string,
  timeZone: string,
): PlanetGroup {
  const isUpBeforeMidnight = getLocalDate(start, timeZone) === nightDate;
  return period === "morning" && isUpBeforeMidnight ? "lateNight" : period;
}
