import { getSunPosition } from "@/lib/astronomy/sun-times";
import { addDays } from "@/lib/calendar-date";
import { getLocalDate, roundToMinute } from "@/lib/format-time";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

/**
 * 中央氣象署預報懸日的街道，順序和預報相同。座標是概略位置，差 1 公里時刻只差 2 秒。
 * azimuth 是往夕陽看過去的方位，由氣象署公布的時刻反推，2021、2024 到 2027 年都相同。
 * minAltitudes 是上半年與下半年，太陽到達街道方位時最低的高度（度，不含大氣折射），低於這個高度的日子不列入。
 * 氣象署沒有公布怎麼選出三天，這是用公布的日期校準的：2025 年起全部符合，再取和前兩年也最符合的範圍的中間值
 */
export const STREETS = [
  { id: "nanping", latitude: 25.017, longitude: 121.3, azimuth: 245, minAltitudes: [2.53, 2.8] },
  { id: "jingguo", latitude: 24.349, longitude: 120.622, azimuth: 247, minAltitudes: [0.57, 0.91] },
  { id: "qingnian", latitude: 22.627, longitude: 120.318, azimuth: 250, minAltitudes: [2.68, 2.7] },
  {
    id: "minzu-nantou",
    latitude: 23.913,
    longitude: 120.684,
    azimuth: 250,
    minAltitudes: [2.46, 2.47],
  },
  {
    id: "minzu-chiayi",
    latitude: 23.481,
    longitude: 120.449,
    azimuth: 265,
    minAltitudes: [2.47, 2.45],
  },
  { id: "gongyi", latitude: 24.144, longitude: 120.663, azimuth: 270, minAltitudes: [1.26, 2.13] },
  {
    id: "zhongxiao",
    latitude: 25.046,
    longitude: 121.525,
    azimuth: 285,
    minAltitudes: [2.51, 2.48],
  },
  { id: "emei", latitude: 25.045, longitude: 121.506, azimuth: 286, minAltitudes: [2.34, 2.64] },
] as const;

export type Street = (typeof STREETS)[number];
export type StreetId = Street["id"];

/** 某條街道連續三天的懸日 */
export interface StreetSunset {
  street: StreetId;
  /** 太陽中心到達街道方位的時刻（毫秒，取整到分），由早到晚三天 */
  days: { date: string; time: number }[];
}

/** 可以查的年份 */
export const FIRST_STREET_YEAR = 2025;
export const LAST_STREET_YEAR = 2050;
/** 太陽到達街道中間的前後幾分鐘適合看，和氣象署的預報相同 */
export const VIEW_MINUTES = 10;

const MINUTE = 60_000;
const DAY = 86_400_000;
// 台灣的中午與晚上 9 點，距離世界時零時的毫秒數；這段時間太陽的方位一直往西移
const NOON = 4 * 3_600_000;
const EVENING = 13 * 3_600_000;
/** 氣象署每次列出三天 */
const DAYS_PER_EVENT = 3;

/** 太陽在這一天下午到達街道方位的時刻，以及那時候的高度 */
function getCrossing(date: string, street: Street) {
  const midnight = Date.parse(date);
  let from = midnight + NOON;
  let to = midnight + EVENING;
  // 每次減半，20 次後不到 0.1 秒
  for (let step = 0; step < 20; step++) {
    const middle = (from + to) / 2;
    if (getSunPosition(middle, street).azimuth < street.azimuth) from = middle;
    else to = middle;
  }
  return { time: roundToMinute(from), altitude: getSunPosition(from, street).altitude };
}

/** 半年內高度第一次變成（不）低於下限的日子；太陽在街道方位時的高度，半年內只會一直升高或降低 */
function findChange(first: string, last: string, street: Street, minAltitude: number): string {
  const isHigh = (days: number) =>
    getCrossing(addDays(first, days), street).altitude >= minAltitude;
  const isHighAtStart = isHigh(0);
  let before = 0;
  let after = (Date.parse(last) - Date.parse(first)) / DAY;
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2);
    if (isHigh(middle) === isHighAtStart) before = middle;
    else after = middle;
  }
  return addDays(first, after);
}

/** 某一年所有街道的懸日，由早到晚。上半年太陽一天比一天高，下半年一天比一天低，因此一年各兩次 */
export function getStreetSunsets(year: number): StreetSunset[] {
  return STREETS.flatMap((street) => {
    const [springAltitude, autumnAltitude] = street.minAltitudes;
    const spring = findChange(`${year}-01-01`, `${year}-06-21`, street, springAltitude);
    const autumn = findChange(`${year}-06-21`, `${year}-12-21`, street, autumnAltitude);
    return [spring, addDays(autumn, -DAYS_PER_EVENT)].map((start) => ({
      street: street.id,
      days: Array.from({ length: DAYS_PER_EVENT }, (_, index) => {
        const date = addDays(start, index);
        return { date, time: getCrossing(date, street).time };
      }),
    }));
  }).sort((a, b) => a.days[0].time - b.days[0].time);
}

/** 還沒看完的懸日，由早到晚；最後一天的時段過了才算結束 */
export function getUpcomingStreetSunsets(now: Date): StreetSunset[] {
  const year = Number(getLocalDate(now, TAIWAN_TIME_ZONE).slice(0, 4));
  return [...getStreetSunsets(year), ...getStreetSunsets(year + 1)].filter(
    (event) => getNextDay(event, now.getTime()) !== undefined,
  );
}

/** 這次懸日裡下一個還看得到的日子；三天都過了時為 undefined */
export function getNextDay({ days }: StreetSunset, now: number) {
  return days.find(({ time }) => time + VIEW_MINUTES * MINUTE >= now);
}

/** 沒有指定年份時的年份：下一次懸日的那一年，不超過可以查的範圍 */
export function getDefaultStreetYear([next]: StreetSunset[]): number {
  return Math.min(Number(next.days[0].date.slice(0, 4)), LAST_STREET_YEAR);
}
