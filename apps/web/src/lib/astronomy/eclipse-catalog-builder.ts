import {
  AngleBetween,
  Body,
  DEG2RAD,
  EclipseKind,
  Equator,
  GeoMoon,
  GeoVector,
  type GlobalSolarEclipseInfo,
  Horizon,
  KM_PER_AU,
  type LunarEclipseInfo,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  Observer,
  ObserverVector,
  RotateVector,
  Rotation_EQJ_EQD,
  SearchGlobalSolarEclipse,
  SearchLocalSolarEclipse,
  SearchLunarEclipse,
  Vector,
  VectorObserver,
} from "astronomy-engine";

import { CITIES, type CityId } from "@/lib/cities";

// 只供 scripts/generate-eclipses.ts 與測試使用；執行期請讀 eclipse-data.json，並只以 import type 引用型別

export type SolarEclipseKind = "total" | "annular" | "hybrid" | "partial";
export type LunarEclipseKind = "total" | "partial" | "penumbral";

// 時刻一律為 UTC 的 ISO 字串（到秒）
export interface SolarCityView {
  // 太陽在地平線上時看得到的類型；全食階段若在日出前或日落後則為 partial
  kind: "total" | "annular" | "partial";
  // 太陽在地平線上時的最大遮蔽比例（0–1）
  obscuration: number;
  // 初虧與復圓，不論太陽是否在地平線上
  begin: string;
  // 可見期間遮蔽最大的時刻
  peak: string;
  end: string;
  // 全食或環食階段；kind 為 partial 時不提供
  totalBegin?: string;
  totalEnd?: string;
  // 初虧至復圓期間太陽在地平線上的起訖；若太陽落下後又升起而分成兩段，取遮蔽最大的那段
  visibleBegin: string;
  visibleEnd: string;
}

export interface SolarEclipse {
  type: "solar";
  slug: string;
  kind: SolarEclipseKind;
  peak: string;
  // 地面上食最深的地點；日偏食不提供。中心線未觸及地面的全食與環食沒有 durationSeconds
  greatest?: {
    latitude: number;
    longitude: number;
    durationSeconds?: number;
    obscuration: number;
  };
  // 只列出看得到的城市
  cities: Partial<Record<CityId, SolarCityView>>;
}

export interface LunarCityView {
  // 本影階段（半影月食為半影階段）月亮全程或部分時間在地平線上
  visibility: "all" | "part";
  // 上述階段中月亮在地平線上的起訖
  visibleBegin: string;
  visibleEnd: string;
}

export interface LunarEclipse {
  type: "lunar";
  slug: string;
  kind: LunarEclipseKind;
  peak: string;
  // 食甚時月面被地球本影遮蔽的比例（0–1）
  obscuration: number;
  contacts: {
    penumbralBegin: string;
    partialBegin?: string;
    totalBegin?: string;
    totalEnd?: string;
    partialEnd?: string;
    penumbralEnd: string;
  };
  // 只列出看得到的城市
  cities: Partial<Record<CityId, LunarCityView>>;
}

export type Eclipse = SolarEclipse | LunarEclipse;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const SAMPLE_INTERVAL = 2 * MINUTE;
const MIN_VISIBLE_OBSCURATION = 0.005;
// 月面進入本影不到 0.1% 時，各家目錄因地影大小取法不同而判定不一，也無法察覺，一律歸為半影月食
const MIN_UMBRAL_OBSCURATION = 0.001;

// 日月半徑採用 NASA 日食預報的數值：太陽在 1 天文單位處為 959.63 角秒，月球為地球赤道半徑的 0.272281 倍。
// astronomy-engine 的太陽較小，全食會多算 3 到 5 秒
const SUN_RADIUS = 695_990 / KM_PER_AU;
const MOON_RADIUS = 1736.65 / KM_PER_AU;
const EARTH_RADIUS = 6378.1366 / KM_PER_AU;
const EARTH_FLATTENING = 0.996647180302104;

function round(value: number, digits: number): number {
  // 加 0 可將 -0 轉為 0，與寫入 JSON 後的值一致
  return Number(value.toFixed(digits)) + 0;
}

function toIsoSeconds(time: number): string {
  return new Date(Math.round(time / 1000) * 1000).toISOString().replace(".000Z", "Z");
}

function getSlug(kind: string, type: Eclipse["type"], peak: string): string {
  return `${kind}-${type}-eclipse-${peak.slice(0, 10)}`;
}

// 從 begin 到 end 每 2 分鐘一個時刻，並包含 end
function getSampleTimes(begin: number, end: number): number[] {
  const times: number[] = [];
  for (let time = begin; time < end; time += SAMPLE_INTERVAL) {
    times.push(time);
  }
  return [...times, end];
}

function getAltitude(body: Body, time: number, observer: Observer): number {
  const date = new Date(time);
  const { ra, dec } = Equator(body, date, observer, true, true);
  return Horizon(date, observer, ra, dec, "normal").altitude;
}

// 以二分法找出 before 與 after 之間越過地平線的時刻（誤差 0.5 秒內），回傳仍在地平線上的一側
function findHorizonCrossing(body: Body, before: number, after: number, observer: Observer) {
  const rising = getAltitude(body, after, observer) > 0;
  let [below, above] = rising ? [before, after] : [after, before];
  while (Math.abs(above - below) > 500) {
    const middle = (below + above) / 2;
    if (getAltitude(body, middle, observer) > 0) {
      above = middle;
    } else {
      below = middle;
    }
  }
  return above;
}

interface Period {
  begin: number;
  end: number;
}

// begin 至 end 期間天體在地平線上的各段起訖，依時間排序
function getPeriodsAboveHorizon(
  body: Body,
  begin: number,
  end: number,
  observer: Observer,
): Period[] {
  const periods: Period[] = [];
  let previous: number | undefined;
  let periodBegin: number | undefined;
  for (const time of getSampleTimes(begin, end)) {
    const isUp = getAltitude(body, time, observer) > 0;
    if (isUp && periodBegin === undefined) {
      periodBegin =
        previous === undefined ? time : findHorizonCrossing(body, previous, time, observer);
    }
    if (!isUp && periodBegin !== undefined && previous !== undefined) {
      periods.push({
        begin: periodBegin,
        end: findHorizonCrossing(body, previous, time, observer),
      });
      periodBegin = undefined;
    }
    previous = time;
  }
  if (periodBegin !== undefined) {
    periods.push({ begin: periodBegin, end });
  }
  return periods;
}

interface Discs {
  sunRadius: number;
  moonRadius: number;
  separation: number;
}

// 從 place 看到的太陽與月球視半徑及中心角距（弧度）；三個向量須為同一座標系的地心向量
function getDiscs(sun: Vector, moon: Vector, place: Vector): Discs {
  const toSun = new Vector(sun.x - place.x, sun.y - place.y, sun.z - place.z, sun.t);
  const toMoon = new Vector(moon.x - place.x, moon.y - place.y, moon.z - place.z, moon.t);
  return {
    sunRadius: Math.asin(SUN_RADIUS / toSun.Length()),
    moonRadius: Math.asin(MOON_RADIUS / toMoon.Length()),
    separation: AngleBetween(toSun, toMoon) * DEG2RAD,
  };
}

// 太陽圓盤被月球遮住的面積比例
function getObscuration({ sunRadius, moonRadius, separation }: Discs): number {
  if (separation >= sunRadius + moonRadius) {
    return 0;
  }
  if (separation <= Math.abs(sunRadius - moonRadius)) {
    return Math.min(1, (moonRadius / sunRadius) ** 2);
  }

  // 兩圓重疊部分為兩個弓形，以公共弦到太陽中心的距離分界
  const sunToChord = (sunRadius ** 2 - moonRadius ** 2 + separation ** 2) / (2 * separation);
  const moonToChord = separation - sunToChord;
  const halfChord = Math.sqrt(sunRadius ** 2 - sunToChord ** 2);
  const overlap =
    sunRadius ** 2 * Math.acos(sunToChord / sunRadius) +
    moonRadius ** 2 * Math.acos(moonToChord / moonRadius) -
    separation * halfChord;
  return overlap / (Math.PI * sunRadius ** 2);
}

function getObserverDiscs(time: number, observer: Observer): Discs {
  const date = new Date(time);
  return getDiscs(
    GeoVector(Body.Sun, date, true),
    GeoMoon(date),
    ObserverVector(date, observer, false),
  );
}

function getSolarObscuration(time: number, observer: Observer): number {
  return getObscuration(getObserverDiscs(time, observer));
}

/** 當地全食或環食的種類與起訖，localPeak 為當地食甚；只有偏食時回傳 null。誤差 0.1 秒內 */
function getCentralPhase(localPeak: number, observer: Observer) {
  const getKind = (time: number) => getKindFromDiscs(getObserverDiscs(time, observer));
  const kind = getKind(localPeak);
  if (kind === "partial") {
    return null;
  }

  // 環食最長約 12 分鐘，食甚前後 15 分鐘一定已經結束
  const [begin, end] = [-HOUR / 4, HOUR / 4].map((offset) => {
    let inside = localPeak;
    let outside = localPeak + offset;
    while (Math.abs(outside - inside) > 100) {
      const middle = (inside + outside) / 2;
      if (getKind(middle) === "partial") {
        outside = middle;
      } else {
        inside = middle;
      }
    }
    return inside;
  });
  return { kind, begin, end };
}

// 月影軸線落在地面的位置與當地所見的日月圓盤；軸線未觸及地面時（central 為 false）取最接近軸線的地點
function getShadowAxisView(time: number) {
  const date = new Date(time);
  const rotation = Rotation_EQJ_EQD(date);
  const sun = RotateVector(rotation, GeoVector(Body.Sun, date, true));
  const moon = RotateVector(rotation, GeoMoon(date));

  // 將地軸方向依扁率拉長，地球即可視為正球體
  const moonZ = moon.z / EARTH_FLATTENING;
  const axis = new Vector(moon.x - sun.x, moon.y - sun.y, moonZ - sun.z / EARTH_FLATTENING, moon.t);
  const axisLength = axis.Length();
  const [x, y, z] = [axis.x / axisLength, axis.y / axisLength, axis.z / axisLength];

  const along = moon.x * x + moon.y * y + moonZ * z;
  const nearest = new Vector(moon.x - along * x, moon.y - along * y, moonZ - along * z, moon.t);
  const distance = nearest.Length();
  const central = distance < EARTH_RADIUS;
  const depth = central ? Math.sqrt(EARTH_RADIUS ** 2 - distance ** 2) : 0;
  const scale = central ? 1 : EARTH_RADIUS / distance;
  const place = new Vector(
    nearest.x * scale - depth * x,
    nearest.y * scale - depth * y,
    (nearest.z * scale - depth * z) * EARTH_FLATTENING,
    moon.t,
  );

  return { central, place, discs: getDiscs(sun, moon, place) };
}

function getKindFromDiscs({
  sunRadius,
  moonRadius,
  separation,
}: Discs): Exclude<SolarEclipseKind, "hybrid"> {
  if (separation >= Math.abs(sunRadius - moonRadius)) {
    return "partial";
  }
  if (moonRadius >= sunRadius) {
    return "total";
  }
  return "annular";
}

// astronomy-engine 不分辨全環食：中心線上同時出現全食與環食即為全環食
function isHybrid(peak: number): boolean {
  const kinds = new Set<SolarEclipseKind>();
  for (const time of getSampleTimes(peak - 4 * HOUR, peak + 4 * HOUR)) {
    const { central, discs } = getShadowAxisView(time);
    if (central) {
      kinds.add(getKindFromDiscs(discs));
    }
  }
  return kinds.has("total") && kinds.has("annular");
}

function getGreatest(
  eclipse: GlobalSolarEclipseInfo,
): { kind: SolarEclipseKind } & Pick<SolarEclipse, "greatest"> {
  const { latitude, longitude, obscuration, peak } = eclipse;
  const peakTime = peak.date.getTime();

  if (latitude === undefined || longitude === undefined || obscuration === undefined) {
    // 中心線未觸及地面時 astronomy-engine 一律回報偏食，但本影或偽本影仍可能掃過極區
    const { place, discs } = getShadowAxisView(peakTime);
    const kind = getKindFromDiscs(discs);
    if (kind === "partial") {
      return { kind };
    }
    const observer = VectorObserver(place, true);
    return {
      kind,
      greatest: {
        latitude: round(observer.latitude, 2),
        longitude: round(observer.longitude, 2),
        obscuration: round(getObscuration(discs), 4),
      },
    };
  }

  const central = getCentralPhase(peakTime, new Observer(latitude, longitude, 0));
  if (!central) {
    throw new Error(`找不到 ${peak} 日食在食甚地點的全食或環食階段`);
  }
  const kind = eclipse.kind === EclipseKind.Total ? "total" : "annular";
  return {
    kind: isHybrid(peakTime) ? "hybrid" : kind,
    greatest: {
      latitude: round(latitude, 2),
      longitude: round(longitude, 2),
      durationSeconds: Math.round((central.end - central.begin) / 1000),
      obscuration: round(obscuration, 4),
    },
  };
}

function getSolarCityView(globalPeak: number, observer: Observer): SolarCityView | undefined {
  const local = SearchLocalSolarEclipse(new Date(globalPeak - DAY), observer);
  const localPeak = local.peak.time.date.getTime();
  if (Math.abs(localPeak - globalPeak) >= DAY / 2) {
    return undefined;
  }

  const begin = local.partial_begin.time.date.getTime();
  const end = local.partial_end.time.date.getTime();
  // 遮蔽比例在食甚前遞增、食甚後遞減，每段可見期間的最大值就在最接近食甚的時刻
  const [best] = getPeriodsAboveHorizon(Body.Sun, begin, end, observer)
    .map((period) => {
      const time = Math.min(Math.max(localPeak, period.begin), period.end);
      return { period, time, obscuration: getSolarObscuration(time, observer) };
    })
    .sort((a, b) => b.obscuration - a.obscuration);
  if (!best || best.obscuration < MIN_VISIBLE_OBSCURATION) {
    return undefined;
  }

  const view: SolarCityView = {
    kind: "partial",
    obscuration: round(best.obscuration, 4),
    begin: toIsoSeconds(begin),
    peak: toIsoSeconds(best.time),
    end: toIsoSeconds(end),
    visibleBegin: toIsoSeconds(best.period.begin),
    visibleEnd: toIsoSeconds(best.period.end),
  };
  const central = getCentralPhase(localPeak, observer);
  if (
    central &&
    [central.begin, central.end].some((time) => getAltitude(Body.Sun, time, observer) > 0)
  ) {
    view.kind = central.kind;
    view.totalBegin = toIsoSeconds(central.begin);
    view.totalEnd = toIsoSeconds(central.end);
  }
  return view;
}

function buildSolarEclipse(eclipse: GlobalSolarEclipseInfo): SolarEclipse {
  const peakTime = eclipse.peak.date.getTime();
  const peak = toIsoSeconds(peakTime);
  const { kind, greatest } = getGreatest(eclipse);

  const cities: SolarEclipse["cities"] = {};
  for (const { id, latitude, longitude } of CITIES) {
    const view = getSolarCityView(peakTime, new Observer(latitude, longitude, 0));
    if (view) {
      cities[id] = view;
    }
  }
  return { type: "solar", slug: getSlug(kind, "solar", peak), kind, peak, greatest, cities };
}

function getLunarKind({ kind, obscuration }: LunarEclipseInfo): LunarEclipseKind {
  if (obscuration < MIN_UMBRAL_OBSCURATION) {
    return "penumbral";
  }
  if (kind === EclipseKind.Total) {
    return "total";
  }
  return "partial";
}

function buildLunarEclipse(eclipse: LunarEclipseInfo): LunarEclipse {
  const kind = getLunarKind(eclipse);
  const peakTime = eclipse.peak.date.getTime();
  const peak = toIsoSeconds(peakTime);

  // sd_* 為各階段的半持續時間（分鐘）
  const contacts: LunarEclipse["contacts"] = {
    penumbralBegin: toIsoSeconds(peakTime - eclipse.sd_penum * MINUTE),
    penumbralEnd: toIsoSeconds(peakTime + eclipse.sd_penum * MINUTE),
  };
  if (kind !== "penumbral") {
    contacts.partialBegin = toIsoSeconds(peakTime - eclipse.sd_partial * MINUTE);
    contacts.partialEnd = toIsoSeconds(peakTime + eclipse.sd_partial * MINUTE);
  }
  if (kind === "total") {
    contacts.totalBegin = toIsoSeconds(peakTime - eclipse.sd_total * MINUTE);
    contacts.totalEnd = toIsoSeconds(peakTime + eclipse.sd_total * MINUTE);
  }

  const semiDuration = (kind === "penumbral" ? eclipse.sd_penum : eclipse.sd_partial) * MINUTE;
  const begin = peakTime - semiDuration;
  const end = peakTime + semiDuration;
  const cities: LunarEclipse["cities"] = {};
  for (const { id, latitude, longitude } of CITIES) {
    const observer = new Observer(latitude, longitude, 0);
    // 清單內的城市月亮落下後，不會在同一次月食中再升起，最多只有一段
    const [period] = getPeriodsAboveHorizon(Body.Moon, begin, end, observer);
    if (period) {
      cities[id] = {
        visibility: period.begin === begin && period.end === end ? "all" : "part",
        visibleBegin: toIsoSeconds(period.begin),
        visibleEnd: toIsoSeconds(period.end),
      };
    }
  }

  return {
    type: "lunar",
    slug: getSlug(kind, "lunar", peak),
    kind,
    peak,
    obscuration: kind === "penumbral" ? 0 : round(eclipse.obscuration, 4),
    contacts,
    cities,
  };
}

// fromYear 至 toYear（皆含，以食甚的 UTC 年份為準）的所有日月食，依時間排序
export function buildEclipses(fromYear: number, toYear: number): Eclipse[] {
  const start = new Date(Date.UTC(fromYear, 0, 1));
  const end = new Date(Date.UTC(toYear + 1, 0, 1));
  const eclipses: Eclipse[] = [];

  let solar = SearchGlobalSolarEclipse(start);
  while (solar.peak.date < end) {
    eclipses.push(buildSolarEclipse(solar));
    solar = NextGlobalSolarEclipse(solar.peak);
  }

  let lunar = SearchLunarEclipse(start);
  while (lunar.peak.date < end) {
    eclipses.push(buildLunarEclipse(lunar));
    lunar = NextLunarEclipse(lunar.peak);
  }

  return eclipses.sort((a, b) => Date.parse(a.peak) - Date.parse(b.peak));
}
