import { getHighlights, getYearEvents, type YearEvent } from "@/lib/astronomy/year-events.server";
import type { City } from "@/lib/cities";

/** 日食與月食的次數；看得到的只計日食、月全食與月偏食 */
export interface EclipseSummary {
  solar: number;
  lunar: number;
  penumbral: number;
  visibleSolar: number;
  visibleLunar: number;
}

function getEclipseSummary(events: YearEvent[]): EclipseSummary {
  const eclipses = events.filter((event) => event.type === "eclipse");
  const solar = eclipses.filter(({ eclipse }) => eclipse.type === "solar");
  const lunar = eclipses.filter(({ eclipse }) => eclipse.type === "lunar");
  const umbral = lunar.filter(({ eclipse }) => eclipse.kind !== "penumbral");

  return {
    solar: solar.length,
    lunar: lunar.length,
    penumbral: lunar.length - umbral.length,
    visibleSolar: solar.filter(({ local }) => local).length,
    visibleLunar: umbral.filter(({ local }) => local).length,
  };
}

/** 整年天象頁需要的資料；getRegionName 把食甚地點的代碼換成目前語系的名稱 */
export function getYearCalendar(year: number, city: City, getRegionName: (code: string) => string) {
  const events = getYearEvents(year, city).map((event) =>
    event.type === "eclipse" && event.region
      ? { ...event, region: getRegionName(event.region) }
      : event,
  );
  const months = Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    return { month, events: events.filter(({ date }) => date.startsWith(month)) };
  });

  return { summary: getEclipseSummary(events), highlights: getHighlights(events), months };
}
