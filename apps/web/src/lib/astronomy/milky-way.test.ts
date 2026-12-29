import {
  Body,
  DefineStar,
  Illumination,
  Observer,
  SearchAltitude,
  SearchHourAngle,
  SearchRiseSet,
} from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { addDays } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { getLocalDate, toLocalIso } from "@/lib/format-time";

import {
  findNextNight,
  getBestNights,
  getMilkyWayNight,
  getMilkyWayNights,
  getTonightDate,
  type Interval,
  MOON_LIMIT,
  type Place,
} from "./milky-way";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const TOLERANCE = 5 * MINUTE;

const PLACES: Record<string, Place> = {
  taipei: resolveCity("taipei"),
  tokyo: resolveCity("tokyo"),
  sydney: resolveCity("sydney"),
  london: resolveCity("london"),
  newYork: resolveCity("new-york"),
  singapore: resolveCity("singapore"),
  capeTown: { latitude: -33.92, longitude: 18.42, timeZone: "Africa/Johannesburg" },
  paris: { latitude: 48.86, longitude: 2.35, timeZone: "Europe/Paris" },
};

// 人馬座 A*，J2000；距離不影響方向
DefineStar(Body.Star1, 17 + 45 / 60 + 40.04 / 3600, -(29 + 28 / 3600), 26_000);

/** 以天文函式庫求出 from 到 to 之間，某個條件成立的時段 */
function getIntervals(
  from: Date,
  to: Date,
  search: (direction: 1 | -1, start: Date) => Date | undefined,
  startsInside: boolean,
): Interval[] {
  const intervals: Interval[] = [];
  let time = from;
  let isInside = startsInside;
  while (time < to) {
    const next = search(isInside ? -1 : 1, time);
    const end = next && next < to ? next : to;
    if (isInside) intervals.push({ start: time.getTime(), end: end.getTime() });
    isInside = !isInside;
    time = end;
  }
  return intervals;
}

function intersect(first: Interval[], second: Interval[]): Interval[] {
  return first.flatMap((a) =>
    second
      .map((b) => ({ start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) }))
      .filter(({ start, end }) => start < end),
  );
}

/** 同樣的條件改用天文函式庫計算：全黑、銀河中心在 10 度以上、月亮在地平線下或夠細 */
function getReference(place: Place, noon: Date, nextNoon: Date) {
  const observer = new Observer(place.latitude, place.longitude, 0);
  const searchCore = (direction: 1 | -1, start: Date) =>
    SearchAltitude(Body.Star1, observer, direction, start, 1.1, 10)?.date;
  const searchSun = (direction: 1 | -1, start: Date) =>
    SearchAltitude(Body.Sun, observer, direction, start, 1, -18)?.date;
  const searchMoon = (direction: 1 | -1, start: Date) =>
    SearchRiseSet(Body.Moon, observer, direction, start, 2)?.date;

  const dusk = searchSun(-1, noon);
  const dark =
    dusk && dusk < nextNoon
      ? // 夜很短時，從同一刻往後找會找到自己
        [{ start: dusk.getTime(), end: searchSun(1, new Date(+dusk + MINUTE))!.getTime() }]
      : [];

  // 下一次先落下，表示現在在天上
  const isUp = (search: typeof searchCore) => {
    const rise = search(1, noon);
    const set = search(-1, noon);
    return Boolean(set && (!rise || set < rise));
  };
  const core = searchCore(1, noon)
    ? getIntervals(noon, nextNoon, searchCore, isUp(searchCore))
    : [];
  const darkCore = intersect(dark, core);

  const middle = new Date((noon.getTime() + nextNoon.getTime()) / 2);
  const illumination = Illumination(Body.Moon, middle).phase_fraction;
  const moonless = getIntervals(
    noon,
    nextNoon,
    (direction, start) => searchMoon(direction === 1 ? -1 : 1, start),
    !isUp(searchMoon),
  );
  return {
    illumination,
    darkCore,
    windows: illumination < MOON_LIMIT ? darkCore : intersect(darkCore, moonless),
  };
}

/** actual 裡每一段夠長的時段，都要在 expected 裡有起訖相近的一段；回傳最大的差距 */
function getLargestGap(actual: Interval[], expected: Interval[], label: string): number {
  // 剛好在 30 分鐘上下的時段，可能只有一邊列出
  const gaps = actual
    .filter(({ start, end }) => end - start > 30 * MINUTE + 2 * TOLERANCE)
    .map(({ start, end }) =>
      Math.min(
        ...expected.map((item) => Math.max(Math.abs(item.start - start), Math.abs(item.end - end))),
      ),
    );
  for (const gap of gaps) expect(gap, label).toBeLessThan(TOLERANCE);
  return Math.max(0, ...gaps);
}

test("core_windows_match_ephemeris", () => {
  let largest = 0;
  let compared = 0;
  for (const [name, place] of Object.entries(PLACES)) {
    for (const night of getMilkyWayNights("2026-12-28", 366, place)) {
      // 全年抽樣；5 與 7、29.5 都不成倍數，各種月相與季節都會抽到
      if (Date.parse(night.date) % (5 * 24 * HOUR)) continue;
      const label = `${name} ${night.date}`;
      const reference = getReference(place, new Date(night.noon), new Date(night.nextNoon));
      expect(night.moon.illumination, label).toBeCloseTo(reference.illumination, 2);
      // 亮面剛好在界線上時，兩邊的判斷可能不同
      if (Math.abs(reference.illumination - MOON_LIMIT) < 0.003) continue;

      largest = Math.max(
        largest,
        getLargestGap(night.windows, reference.windows, label),
        getLargestGap(reference.windows, night.windows, label),
        getLargestGap(night.darkCore, reference.darkCore, label),
      );
      compared += night.windows.length;
    }
  }
  expect(compared).toBeGreaterThan(100);
  // 頁面上寫「相差不到 1 分鐘」
  expect(largest).toBeLessThan(MINUTE);
  console.log(`與天文函式庫的最大差距 ${(largest / MINUTE).toFixed(2)} 分鐘，共 ${compared} 段`);

  // 最高的時刻與高度：無月的七月，台北在中天時最高
  const summer = getMilkyWayNight("2027-07-04", PLACES.taipei);
  const observer = new Observer(25.03, 121.56, 0);
  const transit = SearchHourAngle(Body.Star1, observer, 0, new Date(summer.noon));
  expect(summer.reason).toBeNull();
  // 朔後半天，亮面不到 1%：顯示的是 0%，仍稱為新月
  expect(summer.moon.illumination).toBeLessThan(0.01);
  expect(summer.moon.phase).toBe("new");
  expect(summer.best!.altitude).toBeCloseTo(transit.hor.altitude, 0);
  expect(Math.abs(summer.best!.time - transit.time.date.getTime())).toBeLessThan(TOLERANCE);
  expect(summer.best!.azimuth).toBeCloseTo(180, 0);

  // 十二月的台北：和太陽同方向
  const winter = getMilkyWayNight("2026-12-28", PLACES.taipei);
  expect(winter).toMatchObject({ windows: [], minutes: 0, reason: "sun" });
  const next = findNextNight("2026-12-28", PLACES.taipei)!;
  expect(next.date.slice(0, 7)).toMatch(/^2027-0[12]$/);
  expect(next.minutes).toBeGreaterThanOrEqual(30);

  // 滿月整晚都有月光；月亮較晚升起時只算到升起之前
  expect(getMilkyWayNight("2027-06-18", PLACES.taipei)).toMatchObject({
    windows: [],
    reason: "moon",
  });
  const cut = getMilkyWayNight("2027-06-25", PLACES.taipei);
  expect(cut.windows).toHaveLength(1);
  expect(cut.windows[0].end).toBeLessThan(cut.darkCore[0].end - HOUR);
  expect(cut.windows[0].start).toBe(cut.darkCore[0].start);

  // 倫敦的銀河中心永遠不到 10 度；巴黎夏至前後沒有全黑的夜晚
  expect(getMilkyWayNight("2027-07-04", PLACES.london).reason).toBe("low");
  expect(findNextNight("2027-01-01", PLACES.london)).toBeNull();
  expect(getMilkyWayNight("2027-06-21", PLACES.paris)).toMatchObject({
    dark: null,
    reason: "twilight",
  });
  // 更高的緯度：永晝與永夜都不出錯
  for (const latitude of [69.65, 80, 90, -80, -90]) {
    const place = { latitude, longitude: 18.96, timeZone: "UTC" };
    for (const night of getMilkyWayNights("2026-12-28", 366, place)) {
      expect(Number.isFinite(night.minutes)).toBe(true);
      if (latitude > 0) expect(night.reason).toBe("low");
    }
  }
}, 60_000);

test("year_is_computed_quickly", () => {
  const taipei = PLACES.taipei;
  getMilkyWayNights("2026-12-28", 366, taipei);
  const times = Array.from({ length: 20 }, () => {
    const start = performance.now();
    getMilkyWayNights("2026-12-28", 366, taipei);
    return performance.now() - start;
  }).sort((a, b) => a - b);
  console.log(`366 晚的中位數 ${times[10].toFixed(2)} 毫秒`);
  // 目標是 2 到 3 毫秒，測試環境較忙時放寬
  expect(times[0]).toBeLessThan(10);

  const nights = getMilkyWayNights("2026-12-28", 366, taipei);
  expect(nights).toHaveLength(366);
  expect(nights[0].date).toBe("2026-12-28");
  expect(nights.at(-1)!.date).toBe("2027-12-28");

  // 每個月最多三晚，由長到短挑出，再依日期排列
  const months = getBestNights(nights);
  expect(months.map(({ month }) => month)).toEqual([
    "2026-12",
    ...Array.from({ length: 12 }, (_, index) => `2027-${String(index + 1).padStart(2, "0")}`),
  ]);
  const july = months.find(({ month }) => month === "2027-07")!;
  expect(july.nights).toHaveLength(3);
  const rest = nights.filter(
    ({ date }) => date.startsWith("2027-07") && !july.nights.some((night) => night.date === date),
  );
  for (const night of july.nights) {
    expect(night.minutes).toBeGreaterThanOrEqual(Math.max(...rest.map(({ minutes }) => minutes)));
  }
  expect(july.nights.map(({ date }) => date)).toEqual(july.nights.map(({ date }) => date).sort());
  expect(months[0]).toMatchObject({ nights: [], reason: "sun" });
  expect(getBestNights(getMilkyWayNights("2026-12-28", 366, PLACES.london))[7]).toMatchObject({
    nights: [],
    reason: "low",
  });

  // 一晚是當地正午到隔天正午，換日光節約時間的那天只有 23 或 25 小時
  const newYork = getMilkyWayNights("2026-12-28", 366, PLACES.newYork);
  for (const { date, noon, nextNoon } of newYork) {
    expect(toLocalIso(new Date(noon), PLACES.newYork.timeZone)).toContain(`${date}T12:00:00`);
    expect((nextNoon - noon) / HOUR, date).toBe({ "2027-03-13": 23, "2027-11-06": 25 }[date] ?? 24);
  }
  // 單獨計算一晚與整年的結果相同
  expect(getMilkyWayNight("2027-08-01", PLACES.newYork)).toEqual(
    newYork.find(({ date }) => date === "2027-08-01"),
  );

  // 日出前還是前一晚，日出後是即將到來的這一晚
  expect(getTonightDate(new Date("2026-12-28T04:00:00+08:00"), taipei)).toBe("2026-12-27");
  expect(getTonightDate(new Date("2026-12-28T09:00:00+08:00"), taipei)).toBe("2026-12-28");
  expect(getTonightDate(new Date("2026-12-28T23:00:00+08:00"), taipei)).toBe("2026-12-28");
  expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  expect(getLocalDate(new Date(nights[0].nextNoon), taipei.timeZone)).toBe("2026-12-29");
});
