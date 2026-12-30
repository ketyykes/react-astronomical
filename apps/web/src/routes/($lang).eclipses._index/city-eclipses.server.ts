import type { Locale } from "@/i18n/config";
import type {
  LunarEclipse,
  LunarEclipseKind,
  SolarEclipseKind,
} from "@/lib/astronomy/eclipse-catalog-builder";
import { getVisibleLunarObscuration } from "@/lib/astronomy/eclipse-simulation.server";
import {
  getAllEclipses,
  getNextVisibleLunarEclipse,
  getNextVisibleSolarEclipse,
  getUpcomingEclipses,
} from "@/lib/astronomy/eclipses.server";
import type { City, CityId } from "@/lib/cities";
import {
  type EclipseType,
  type EclipseVisibility,
  getBestTime,
  getFullSeconds,
  getVisibility,
} from "@/lib/eclipse-format";
import { findEclipseMap } from "@/lib/eclipse-map/eclipse-map.server";
import { getLongestPlace } from "@/lib/eclipse-map/eclipse-regions";
import { getFormatter, toWholeMinute } from "@/lib/format-time";

interface NextEclipse {
  slug: string;
  // 所選城市看得到的那一段中，遮得最多的時刻
  time: Date;
  // 看得到的時段中最大的遮蔽比例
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
  visibility: EclipseVisibility;
};

export interface UpcomingYear {
  year: string;
  eclipses: UpcomingEclipse[];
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
    time: toWholeMinute(getBestTime(eclipse, cityId)),
    obscuration: view.obscuration,
    visibleBegin: toWholeMinute(view.visibleBegin),
    visibleEnd: toWholeMinute(view.visibleEnd),
    fullSeconds: getFullSeconds(view, view),
  };
}

function toNextLunar(
  eclipse: LunarEclipse | undefined | null,
  cityId: CityId,
): NextLunarEclipse | null {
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
    time: toWholeMinute(getBestTime(eclipse, cityId)),
    obscuration: getVisibleLunarObscuration(eclipse, cityId),
    visibleBegin: toWholeMinute(visibleBegin),
    visibleEnd: toWholeMinute(visibleEnd),
    fullSeconds,
  };
}

/** 所選城市下一次看得到全食階段的月全食，也就是血月；整段或一部分都算 */
function getNextBloodMoon(now: Date, cityId: CityId): NextLunarEclipse | null {
  for (const eclipse of getAllEclipses()) {
    if (eclipse.type !== "lunar" || eclipse.kind !== "total") continue;
    const next = toNextLunar(eclipse, cityId);
    const { totalEnd } = eclipse.contacts;
    // 全食結束後月亮就不再是暗紅色，即使偏食還在進行
    const isUpcoming = totalEnd !== undefined && Date.parse(totalEnd) > now.getTime();
    if (next && next.fullSeconds > 0 && isUpcoming && next.visibleEnd > now) return next;
  }
  return null;
}

/** 所選城市下一次看得到的日食、月食（不含半影月食）與月全食，資料範圍內沒有時為 null */
export function getNextEclipses(now: Date, city: City) {
  return {
    solar: getNextSolar(now, city.id),
    lunar: toNextLunar(getNextVisibleLunarEclipse(now, city.id), city.id),
    bloodMoon: getNextBloodMoon(now, city.id),
  };
}

export interface NextTotalEclipse {
  slug: string;
  peak: Date;
  // 全食最久的地點與長度；英文的地點含介系詞
  place: string;
  durationSeconds: number;
}

/** 全球下一次日全食，不論所選城市看不看得到；資料範圍內沒有時為 null */
export function getNextTotalEclipse(now: Date, locale: Locale): NextTotalEclipse | null {
  for (const { type, kind, slug, peak } of getAllEclipses()) {
    if (type !== "solar" || kind !== "total" || Date.parse(peak) <= now.getTime()) {
      continue;
    }
    const longest = findEclipseMap(slug)?.path?.longest;
    const place = getLongestPlace(slug, locale);
    if (longest && place) {
      return { slug, peak: new Date(peak), place, durationSeconds: longest.durationSeconds };
    }
  }
  return null;
}

/** 未來 10 年的日食與月食（含進行中），依所選城市的當地年份分組；hiddenCount 是看不到或難以察覺的次數 */
export function getUpcomingYears(now: Date, city: City, visibleOnly: boolean) {
  const yearFormatter = getFormatter("en", { timeZone: city.timeZone, year: "numeric" });
  const years: UpcomingYear[] = [];
  let hiddenCount = 0;

  for (const eclipse of getUpcomingEclipses(now, city.id)) {
    const visibility = getVisibility(eclipse, city.id);
    if (visibility === "none" || visibility === "faint") {
      hiddenCount += 1;
      if (visibleOnly) continue;
    }

    // 看不到的只列日期，不取整分：2027 年 2 月日環食在台灣是 23:59:33，取整後會變成隔天
    const bestTime = getBestTime(eclipse, city.id);
    const time = visibility === "none" ? bestTime : toWholeMinute(bestTime);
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
  return { years, hiddenCount };
}
