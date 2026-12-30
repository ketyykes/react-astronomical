import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { ShowerNight, Sky } from "@/lib/astronomy/meteor-showers.server";
import { formatDate, formatTime } from "@/lib/format-time";

const HOUR = 3_600_000;

/** 極大時刻的預報本身有數小時誤差，只呈現到整點 */
export function roundToHour(peak: Date): Date {
  return new Date(Math.round(peak.getTime() / HOUR) * HOUR);
}

/** 最佳觀賞時段的當地日期與時刻；跨過午夜時起訖各自標日期 */
export function formatWindow(
  t: TFunction<"meteors">,
  { from, to }: { from: Date; to: Date },
  locale: Locale,
  timeZone: string,
): string {
  const values = {
    fromDate: formatDate(from, locale, timeZone),
    from: formatTime(from, locale, timeZone),
    toDate: formatDate(to, locale, timeZone),
    to: formatTime(to, locale, timeZone),
  };
  if (values.fromDate === values.toDate) {
    return t("window.sameDay", values);
  }
  return t("window.overnight", values);
}

/** 月光影響的文字代碼；月亮明亮但最佳時段不受影響時，不能說成沒有月光 */
export function getMoonKey(
  interference: "none" | "mild" | "severe",
  illumination: number,
): "none" | "outsideWindow" | "mild" | "severe" {
  if (interference === "none" && illumination >= 0.5) {
    return "outsideWindow";
  }
  return interference;
}

/** 三種天空每小時約幾顆的文字；不到 1 顆時不寫 0 */
export function getSkyRates(t: TFunction<"meteors">, rates: Record<Sky, number>) {
  const getCount = (count: number) => (count === 0 ? t("rate.few") : t("rate.about", { count }));
  return {
    darkRate: getCount(rates.dark),
    suburbRate: getCount(rates.suburb),
    cityRate: getCount(rates.city),
  };
}

/** 說明所選城市何時看得到、大約幾顆，看不到時說明原因；每句都可單獨引用 */
export function getViewingText(
  t: TFunction<"meteors">,
  { best, moon, isRadiantNeverUp }: Pick<ShowerNight, "best" | "moon" | "isRadiantNeverUp">,
  cityName: string,
  locale: Locale,
  timeZone: string,
): string {
  if (best) {
    return t("answer.best", {
      city: cityName,
      window: formatWindow(t, best, locale, timeZone),
      ...getSkyRates(t, best.rates),
      moon: t(`moon.${getMoonKey(best.interference, moon.illumination)}`),
    });
  }
  if (isRadiantNeverUp) {
    return t("answer.belowHorizon", { city: cityName });
  }
  return t("answer.lowRate", { city: cityName });
}
