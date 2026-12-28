import {
  Body,
  Illumination,
  Observer,
  SearchAltitude,
  SearchHourAngle,
  SearchRiseSet,
} from "astronomy-engine";

import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { getPeakKp, type KpPeriod, type StormScale } from "@/lib/aurora/kp-forecast.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { getLocalDate } from "@/lib/format-time";

const DAY = 86_400_000;
const NIGHT_COUNT = 3;
// 太陽低於此仰角（度）才算天黑
const DARK_SUN_ALTITUDE = -12;

export interface NightKp {
  // 天黑時段內預報的最高 Kp；進行中的夜晚只看還沒過去的部分
  max: number;
  stormScale: StormScale | null;
  // 預報只涵蓋這一晚的一部分
  isPartial: boolean;
}

export interface NightMoon {
  // 夜晚中間時刻被照亮的比例，0 至 1
  illumination: number;
  // 天黑時段內月亮在地平線上的情形：整段、一部分、完全沒有
  visibility: "all" | "part" | "none";
}

interface NightConditions {
  // 沒有任何預報涵蓋時為 null
  kp: NightKp | null;
  moon: NightMoon;
}

// date 為這一晚所屬的當地日期（YYYY-MM-DD），由正午算起；夏末可能過了午夜才天黑，start 就落在隔天
export type AuroraNight =
  | ({ date: string; darkness: "night"; start: Date; end: Date } & NightConditions)
  // 正午的天色也夠暗，沒有起訖
  | ({ date: string; darkness: "allDay" } & NightConditions)
  // 永晝或整晚都有曙暮光，天空不夠暗
  | { date: string; darkness: "none" };

type Darkness = { type: "night" | "allDay"; start: Date; end: Date } | { type: "none" };

/** 太陽中天（當地真正的正午）到隔天中天之間天黑的時段；整天天黑時為整段 */
function getDarkness(noon: Date, nextNoon: Date, observer: Observer): Darkness {
  // 太陽在中天時最高，連這時都夠暗就是整天天黑
  if (getHorizontalPosition(Body.Sun, noon, observer).altitude < DARK_SUN_ALTITUDE) {
    return { type: "allDay", start: noon, end: nextNoon };
  }
  const limitDays = (nextNoon.getTime() - noon.getTime()) / DAY;
  const search = (direction: 1 | -1) =>
    SearchAltitude(Body.Sun, observer, direction, noon, limitDays, DARK_SUN_ALTITUDE)?.date;
  const start = search(-1);
  const end = search(1);
  return start && end ? { type: "night", start, end } : { type: "none" };
}

function getNightKp(periods: KpPeriod[], from: Date, to: Date): NightKp | null {
  const peak = getPeakKp(periods, from, to);
  if (!peak) {
    return null;
  }
  const covered = periods.reduce((sum, { start, end }) => {
    const overlap =
      Math.min(end.getTime(), to.getTime()) - Math.max(start.getTime(), from.getTime());
    return sum + Math.max(overlap, 0);
  }, 0);
  return {
    max: peak.kp,
    stormScale: peak.stormScale,
    isPartial: covered < to.getTime() - from.getTime(),
  };
}

function getNightMoon(start: Date, end: Date, observer: Observer): NightMoon {
  const limitDays = (end.getTime() - start.getTime()) / DAY;
  const hasCrossing = [1, -1].some((direction) =>
    SearchRiseSet(Body.Moon, observer, direction, start, limitDays),
  );
  const middle = new Date((start.getTime() + end.getTime()) / 2);
  let visibility: NightMoon["visibility"] = "part";
  if (!hasCrossing) {
    // 月出月落以月面上緣計算，起訖時月亮可能剛好在地平線附近，因此看中間時刻
    const { altitude } = getHorizontalPosition(Body.Moon, middle, observer);
    visibility = altitude > 0 ? "all" : "none";
  }
  return { illumination: Illumination(Body.Moon, middle).phase_fraction, visibility };
}

/** 接下來三晚的觀賞條件，正在進行的夜晚算第一晚；沒有 Kp 預報時 periods 為 null */
export function getAuroraNights(
  now: Date,
  { latitude, longitude, timeZone }: Pick<AuroraPlace, "latitude" | "longitude" | "timeZone">,
  periods: KpPeriod[] | null,
): AuroraNight[] {
  const observer = new Observer(latitude, longitude, 0);
  const nights: AuroraNight[] = [];
  let noon = SearchHourAngle(Body.Sun, observer, 0, now, -1).time.date;

  while (nights.length < NIGHT_COUNT) {
    const nextNoon = SearchHourAngle(Body.Sun, observer, 0, new Date(noon.getTime() + DAY / 2)).time
      .date;
    const date = getLocalDate(noon, timeZone);
    const darkness = getDarkness(noon, nextNoon, observer);
    noon = nextNoon;

    if (darkness.type === "none") {
      // 不會天黑的日子過了午夜就算新的一天
      if (date >= getLocalDate(now, timeZone)) {
        nights.push({ date, darkness: "none" });
      }
      continue;
    }
    const { type, start, end } = darkness;
    if (end <= now) {
      continue;
    }
    const conditions = {
      kp: periods && getNightKp(periods, start > now ? start : now, end),
      moon: getNightMoon(start, end, observer),
    };
    if (type === "allDay") {
      nights.push({ date, darkness: type, ...conditions });
    } else {
      nights.push({ date, darkness: type, start, end, ...conditions });
    }
  }
  return nights;
}
