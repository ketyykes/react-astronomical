import { isSelectableDate } from "@/lib/calendar-date";
import { getLocalDate } from "@/lib/format-time";
import {
  getNextDate,
  getSighting,
  type Sighting,
  type Spot,
  SPOTS,
} from "@/lib/sun-spots/sightings.server";
import { getDelay, getMiniSkyline } from "@/lib/sun-spots/skyline.server";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";
import type { SunSpotId, SunSpotKind } from "@/lib/sun-spots/sun-spots";

// 海拔這麼高以上算在山上（公尺）
const HIGHLAND = 1000;

export interface SpotItem {
  id: SunSpotId;
  time: number;
  azimuth: number;
  // 和平坦的地平線差多少分鐘，正值代表被擋住
  delay: number;
  isHighland: boolean;
  // 縮圖裡天際線以下的範圍
  skyline: string;
}

export interface SpotGroup {
  kind: SunSpotKind;
  date: string;
  // 由早到晚
  items: SpotItem[];
}

function getItem({ spot, sighting }: { spot: Spot; sighting: Sighting }): SpotItem {
  return {
    id: spot.id,
    time: sighting.time,
    azimuth: sighting.azimuth,
    delay: getDelay(spot, sighting),
    isHighland: spot.elevation >= HIGHLAND,
    skyline: getMiniSkyline(spot, sighting),
  };
}

function getGroup(kind: SunSpotKind, now: Date, date: string | null): SpotGroup {
  const spots = SPOTS.filter((spot) => spot.kind === kind);
  const groupDate = date ?? getNextDate(spots, now);
  // 以沒有取整的時刻排，同一分鐘的先後才會正確
  const items = spots
    .map((spot) => ({ spot, sighting: getSighting(spot, groupDate) }))
    .sort((a, b) => a.sighting.exactTime - b.sighting.exactTime)
    .map(getItem);
  return { kind, date: groupDate, items };
}

/** 每個地點在選擇的日子看得到太陽的時刻；沒有選擇或日期無效時，日出與日落各自用下一次 */
export function getSpotList(now: Date, param: string | null) {
  const date = param !== null && isSelectableDate(param) ? param : null;
  const today = getLocalDate(now, TAIWAN_TIME_ZONE);
  const newYear = `${today.slice(0, 4)}-01-01`;
  return {
    now,
    // 網址指定的日期
    date,
    // 下一次日出的日期，沒有指定日期時日期欄位使用
    nextDate: getNextDate(
      SPOTS.filter(({ kind }) => kind === "sunrise"),
      now,
    ),
    // 今天或之後的第一個元旦
    newYear: today === newYear ? newYear : `${Number(today.slice(0, 4)) + 1}-01-01`,
    sunrise: getGroup("sunrise", now, date),
    sunset: getGroup("sunset", now, date),
  };
}
