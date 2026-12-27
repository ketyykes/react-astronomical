import type {
  Eclipse,
  LunarEclipseKind,
  SolarEclipseKind,
} from "@/lib/astronomy/eclipse-catalog-builder";
import {
  getEclipses,
  getNextVisibleLunarEclipse,
  getNextVisibleSolarEclipse,
} from "@/lib/astronomy/eclipses.server";
import type { City, CityId } from "@/lib/cities";
import { getFormatter } from "@/lib/format-time";

const DAY = 86_400_000;
const LIST_YEARS = 10;

export type EclipseType =
  | { type: "solar"; kind: SolarEclipseKind }
  | { type: "lunar"; kind: LunarEclipseKind };

interface NextEclipse {
  slug: string;
  // 所選城市看得到的那一段中，遮得最多的時刻
  time: Date;
  obscuration: number;
  visibleBegin: Date;
  visibleEnd: Date;
  // 看得到的全食或環食長度，沒有時為 0
  fullSeconds: number;
}

export interface NextSolarEclipse extends NextEclipse {
  type: "solar";
  // 所選城市看到的類型，可能與全球類型不同
  kind: SolarEclipseKind;
  globalKind: SolarEclipseKind;
  // 日出或日落時遮得最多，表示食甚時太陽在地平線下
  detail: "total" | "annular" | "partial" | "atSunrise" | "atSunset";
}

export interface NextLunarEclipse extends NextEclipse {
  type: "lunar";
  kind: LunarEclipseKind;
  // Cut：月亮在途中升起或落下；Missed：全食時月亮在地平線下
  detail: "partial" | "partialCut" | "total" | "totalCut" | "totalMissed";
}

export type UpcomingEclipse = EclipseType & {
  slug: string;
  time: Date;
  // 日食為所選城市的遮蔽比例，看不到時不提供；月食各地相同
  obscuration?: number;
  visibility: "total" | "annular" | "partial" | "all" | "part" | "faint" | "none";
};

export interface UpcomingYear {
  year: string;
  eclipses: UpcomingEclipse[];
}

// 所選城市看得到的時段中最接近食甚的時刻；看不到時為全球食甚
function getBestTime(eclipse: Eclipse, cityId: CityId): Date {
  const peak = Date.parse(eclipse.peak);
  if (eclipse.type === "solar") {
    return new Date(eclipse.cities[cityId]?.peak ?? peak);
  }
  const view = eclipse.cities[cityId];
  if (!view) {
    return new Date(peak);
  }
  return new Date(
    Math.min(Math.max(peak, Date.parse(view.visibleBegin)), Date.parse(view.visibleEnd)),
  );
}

// 全食階段與可見時段重疊的秒數
function getFullSeconds(
  { totalBegin, totalEnd }: { totalBegin?: string; totalEnd?: string },
  { visibleBegin, visibleEnd }: { visibleBegin: string; visibleEnd: string },
): number {
  if (!totalBegin || !totalEnd) {
    return 0;
  }
  const begin = Math.max(Date.parse(totalBegin), Date.parse(visibleBegin));
  const end = Math.min(Date.parse(totalEnd), Date.parse(visibleEnd));
  return Math.max(0, (end - begin) / 1000);
}

function getNextSolar(now: Date, cityId: CityId): NextSolarEclipse | null {
  const eclipse = getNextVisibleSolarEclipse(now, cityId);
  const view = eclipse?.cities[cityId];
  if (!eclipse || !view) {
    return null;
  }

  let detail: NextSolarEclipse["detail"] = view.kind;
  if (view.peak === view.visibleBegin) {
    detail = "atSunrise";
  } else if (view.peak === view.visibleEnd) {
    detail = "atSunset";
  }

  return {
    type: "solar",
    slug: eclipse.slug,
    kind: view.kind,
    globalKind: eclipse.kind,
    detail,
    time: getBestTime(eclipse, cityId),
    obscuration: view.obscuration,
    visibleBegin: new Date(view.visibleBegin),
    visibleEnd: new Date(view.visibleEnd),
    fullSeconds: getFullSeconds(view, view),
  };
}

function getNextLunar(now: Date, cityId: CityId): NextLunarEclipse | null {
  const eclipse = getNextVisibleLunarEclipse(now, cityId);
  const view = eclipse?.cities[cityId];
  if (!eclipse || !view) {
    return null;
  }

  const { peak, kind, contacts } = eclipse;
  const { visibleBegin, visibleEnd } = view;
  const fullSeconds = getFullSeconds(contacts, view);

  let detail: NextLunarEclipse["detail"];
  if (kind === "total") {
    const { totalBegin = peak, totalEnd = peak } = contacts;
    if (fullSeconds === 0) {
      detail = "totalMissed";
    } else if (visibleBegin > totalBegin || visibleEnd < totalEnd) {
      detail = "totalCut";
    } else {
      detail = "total";
    }
  } else {
    detail = peak < visibleBegin || peak > visibleEnd ? "partialCut" : "partial";
  }

  return {
    type: "lunar",
    slug: eclipse.slug,
    kind,
    detail,
    time: getBestTime(eclipse, cityId),
    obscuration: eclipse.obscuration,
    visibleBegin: new Date(visibleBegin),
    visibleEnd: new Date(visibleEnd),
    fullSeconds,
  };
}

/** 所選城市下一次看得到的日食與月食（不含半影月食），資料範圍內沒有時為 null */
export function getNextEclipses(now: Date, city: City) {
  return { solar: getNextSolar(now, city.id), lunar: getNextLunar(now, city.id) };
}

function getVisibility(eclipse: Eclipse, cityId: CityId): UpcomingEclipse["visibility"] {
  if (eclipse.type === "solar") {
    return eclipse.cities[cityId]?.kind ?? "none";
  }
  const view = eclipse.cities[cityId];
  if (!view) {
    return "none";
  }
  return eclipse.kind === "penumbral" ? "faint" : view.visibility;
}

/** 未來 10 年的日食與月食（含進行中），依所選城市的當地年份分組 */
export function getUpcomingYears(now: Date, city: City, visibleOnly: boolean): UpcomingYear[] {
  const until = new Date(now);
  until.setUTCFullYear(until.getUTCFullYear() + LIST_YEARS);
  const yearFormatter = getFormatter("en", { timeZone: city.timeZone, year: "numeric" });
  const years: UpcomingYear[] = [];

  // 往前多取一天，才會包含食甚已過但尚未結束的那一次
  for (const eclipse of getEclipses(new Date(now.getTime() - DAY), until)) {
    const view = eclipse.cities[city.id];
    const visibility = getVisibility(eclipse, city.id);
    const isOver = Date.parse(view?.visibleEnd ?? eclipse.peak) <= now.getTime();
    if (isOver || (visibleOnly && (visibility === "none" || visibility === "faint"))) {
      continue;
    }

    const time = getBestTime(eclipse, city.id);
    const year = yearFormatter.format(time);
    if (years.at(-1)?.year !== year) {
      years.push({ year, eclipses: [] });
    }
    const obscuration =
      eclipse.type === "solar" ? eclipse.cities[city.id]?.obscuration : eclipse.obscuration;
    // type 與 kind 的組合來自同一筆資料，展開後 TypeScript 無法保留兩者的對應
    const type = { type: eclipse.type, kind: eclipse.kind } as EclipseType;
    years.at(-1)?.eclipses.push({ ...type, slug: eclipse.slug, time, obscuration, visibility });
  }
  return years;
}
