import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { getDirectionKey } from "@/lib/direction";
import { getFormatter } from "@/lib/format-time";

import type { CityView } from "./constellation-details.server";

export type ConstellationText = TFunction<["constellations", "common", "cities"]>;

// 仰角高於此值（度）時方位已難以分辨，改說在頭頂
export const OVERHEAD_ALTITUDE = 80;

// 最高仰角低於此值（度）時，幾乎貼著地平線
const GRAZING_ALTITUDE = 6;

function formatMonth(month: number, locale: Locale): string {
  return getFormatter(locale, { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2001, month - 1, 15)),
  );
}

function getMonthsText(t: ConstellationText, months: number[], locale: Locale): string {
  const from = formatMonth(months[0], locale);
  if (months.length === 1) {
    return t("months.single", { month: from });
  }
  return t("months.range", { from, to: formatMonth(months.at(-1)!, locale) });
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

/** 下一個適合的月份，例如「7月」 */
export function getNextMonthText({ visibility }: CityView, locale: Locale): string {
  return formatMonth(visibility.nextMonth!, locale);
}

function getReasonKey(altitude: number) {
  if (altitude <= 0) {
    return "belowHorizon";
  }
  return altitude <= GRAZING_ALTITUDE ? "grazing" : "low";
}

/**
 * 與日期無關的答案：什麼月份、往哪裡看，或是為什麼看不到。
 * 頁面與網頁描述共用，每句都可單獨引用
 */
export function getAnswerSentences(
  t: ConstellationText,
  { id, visibility, visibleStars }: CityView,
  cityName: string,
  locale: Locale,
): string[] {
  const { status, culmination, visibleLatitudes, bestMonths } = visibility;
  const altitude = Math.round(culmination.altitude);
  const values = { name: t(`names.${id}`), city: cityName, altitude };

  if (status === "visible") {
    const isOverhead = culmination.altitude >= OVERHEAD_ALTITUDE;
    const best = t(isOverhead ? "detail.bestOverhead" : "detail.best", {
      ...values,
      months: getMonthsText(t, bestMonths, locale),
      direction: t(`common:directions.${getDirectionKey(culmination.azimuth)}`),
    });
    return visibility.isCircumpolar ? [best, t("detail.circumpolar", values)] : [best];
  }

  // 只需要說出離這個城市較近的那一側
  const limit =
    culmination.azimuth === 180
      ? { south: -90, north: visibleLatitudes.north }
      : { south: visibleLatitudes.south, north: 90 };
  const reason = t(`detail.${status}.${getReasonKey(altitude)}`, values);
  const latitude = t(`detail.${status}.latitude`, {
    latitudes: getVisibleLatitudesText(t, limit),
  });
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
}

/** 網頁的標題與描述；view 為預設城市的結果，star 為最亮的恆星名稱 */
export function getPageText(
  t: ConstellationText,
  view: CityView,
  star: string,
  cityName: string,
  locale: Locale,
) {
  const name = t(`names.${view.id}`);
  const isVisible = view.visibility.status === "visible";
  // 看得到時第一句就是答案；看不到時還要說明去哪裡才看得到
  const answer = getAnswerSentences(t, view, cityName, locale)
    .slice(0, isVisible ? 1 : 2)
    .join(locale === "en" ? " " : "");
  return {
    title: t(isVisible ? "detail.meta.title" : "detail.meta.hiddenTitle", { name }),
    description: t("detail.meta.description", { answer, name, star }),
  };
}
