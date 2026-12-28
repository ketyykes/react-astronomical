import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { City } from "@/lib/cities";
import { formatMonthName, getPeakHeight, OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";

import type { CityView } from "./constellation-details.server";

export type ConstellationText = TFunction<["constellations", "common", "cities"]>;

// 最高仰角低於此值（度）時，幾乎貼著地平線
const GRAZING_ALTITUDE = 6;

function getMonthsText(t: ConstellationText, months: number[], locale: Locale): string {
  const from = formatMonthName(months[0], locale);
  if (months.length === 1) {
    return t("months.single", { month: from });
  }
  return t("months.range", { from, to: formatMonthName(months.at(-1)!, locale) });
}

export function getLatitudeText(t: ConstellationText, latitude: number): string {
  const degrees = Math.abs(Math.round(latitude));
  if (degrees === 0) {
    return t("latitudes.equator");
  }
  return t(latitude > 0 ? "latitudes.north" : "latitudes.south", { degrees });
}

/** 星座中心升得到 10 度的緯度，例如「北緯約 20 度以南」 */
export function getVisibleLatitudesText(
  t: ConstellationText,
  { south, north }: { south: number; north: number },
): string {
  if (south <= -90) {
    return t("latitudes.southOf", { latitude: getLatitudeText(t, north) });
  }
  if (north >= 90) {
    return t("latitudes.northOf", { latitude: getLatitudeText(t, south) });
  }
  return t("latitudes.between", {
    south: getLatitudeText(t, south),
    north: getLatitudeText(t, north),
  });
}

/** 下一個適合的月份，例如「7月」；和這個月相同時是一整年後，寫成「明年 7月」 */
export function getNextMonthText(
  t: ConstellationText,
  nextMonth: number,
  currentMonth: number,
  locale: Locale,
): string {
  const month = formatMonthName(nextMonth, locale);
  return nextMonth === currentMonth ? t("months.nextYear", { month }) : month;
}

/** 看不到或看不完整的原因 */
function getReasonText(
  t: ConstellationText,
  status: "partial" | "hidden",
  altitude: number,
  values: { name: string; city: string },
): string {
  const height = getPeakHeight(altitude);
  if (!height) {
    return t(`detail.${status}.belowHorizon`, values);
  }
  return t(`detail.${status}.${altitude <= GRAZING_ALTITUDE ? "grazing" : "low"}`, {
    ...values,
    height: t(`heights.${height.key}`, { degrees: height.degrees }),
  });
}

/**
 * 與日期無關的答案：什麼月份、往哪裡看，或是為什麼看不到。
 * 頁面與網頁描述共用，每句都可單獨引用
 */
export function getAnswerSentences(
  t: ConstellationText,
  { id, visibility, visibleStars }: CityView,
  city: City,
  locale: Locale,
): string[] {
  const { status, culmination, visibleLatitudes, bestMonths } = visibility;
  const values = {
    name: t(`names.${id}`),
    city: t(`cities:${city.id}`),
    direction: t(`common:directions.${getDirectionKey(culmination.azimuth)}`),
  };

  if (status === "visible") {
    const isOverhead = culmination.altitude >= OVERHEAD_ALTITUDE;
    const best = t(isOverhead ? "detail.bestOverhead" : "detail.best", {
      ...values,
      months: getMonthsText(t, bestMonths, locale),
      altitude: Math.round(culmination.altitude),
    });
    return visibility.isCircumpolar ? [best, t("detail.circumpolar", values)] : [best];
  }

  const reason = getReasonText(t, status, culmination.altitude, values);
  const latitude = t(`detail.${status}.latitude`, { place: getPlaceText() });
  if (status === "hidden") {
    return [reason, latitude];
  }

  const [brightest] = visibleStars;
  const star = t(visibleStars.length === 1 ? "detail.partial.star" : "detail.partial.stars", {
    star: brightest.name,
    stars: new Intl.ListFormat(locale).format(visibleStars.map(({ name }) => name)),
    months: getMonthsText(t, bestMonths, locale),
    direction: t(`common:directions.${getDirectionKey(brightest.culmination.azimuth)}`),
    altitude: Math.round(brightest.culmination.altitude),
  });
  return [reason, star, latitude];

  // 只說出離這個城市較近的那一側
  function getPlaceText(): string {
    const isSouth = culmination.azimuth === 180;
    const limit = isSouth ? visibleLatitudes.north : visibleLatitudes.south;
    if (Math.round(limit) === Math.round(city.latitude)) {
      return t("latitudes.slightlyBeyond", values);
    }
    const latitude = getLatitudeText(t, limit);
    return t("latitudes.beyond", {
      latitudes: t(isSouth ? "latitudes.southOf" : "latitudes.northOf", { latitude }),
    });
  }
}

/** 網頁的標題與描述；view 為預設城市的結果，star 為最亮的恆星名稱 */
export function getPageText(
  t: ConstellationText,
  view: CityView,
  star: string,
  city: City,
  locale: Locale,
) {
  const name = t(`names.${view.id}`);
  const isVisible = view.visibility.status === "visible";
  // 看得到時第一句就是答案；看不到時還要說明去哪裡才看得到
  const answer = getAnswerSentences(t, view, city, locale)
    .slice(0, isVisible ? 1 : 2)
    .join(locale === "en" ? " " : "");
  return {
    title: t(isVisible ? "detail.meta.title" : "detail.meta.hiddenTitle", { name }),
    description: t("detail.meta.description", { answer, name, star }),
  };
}
