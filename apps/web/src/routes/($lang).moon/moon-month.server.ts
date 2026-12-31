import { Libration } from "astronomy-engine";

import { getMoonPhase } from "@/lib/astronomy/moon-times.server";
import { createDayStart, getEvening } from "@/lib/astronomy/moon.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";

import { MONTH_NIGHTS, type MoonView } from "./moon-view";

// 平均距離 384,400 公里時，月面的視直徑（度）
const AVERAGE_DIAMETER = 0.518;

const round = (value: number, digits = 2) => Number(value.toFixed(digits));

/** 某個時刻從地球看到的月面 */
function getMoonView(time: number): MoonView {
  const { elat, elon, diam_deg } = Libration(new Date(time));
  const { phaseAngle, illumination } = getMoonPhase(time);
  return {
    // 直射點的緯度最多 1.6 度，視為 0
    sunLongitude: round((elon + 180 - phaseAngle + 360) % 360),
    latitude: round(elat),
    longitude: round(elon),
    size: round(diam_deg / AVERAGE_DIAMETER, 3),
    percent: Math.round(illumination * 100),
  };
}

/** 從 date 起每天晚上 9 點的月面，剛好走完一次盈虧 */
export function getMoonMonthViews(date: string, city: City): MoonView[] {
  const getDayStart = createDayStart(city);
  return Array.from({ length: MONTH_NIGHTS + 1 }, (_, index) =>
    getMoonView(getEvening(addDays(date, index), getDayStart)),
  );
}
