import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";
import { getDaySun } from "@/lib/live-sky/sun-light";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

import { getOffset, getSunState, type Street, type StreetDay } from "./street-scene";

/** 寫在控制項上的日期、時刻與太陽的位置 */
export function useStreetTexts() {
  const { t } = useTranslation("street-sunsets");
  const { locale } = useLocale();

  return {
    getDayLabel: ({ kind, date }: Pick<StreetDay, "kind" | "date">) =>
      kind === "before" || kind === "after"
        ? t(`view.days.${kind}`)
        : formatDate(new Date(date), locale, "UTC", "short"),
    getTimeText: (date: string, time: number) =>
      t("view.time", {
        date: formatFullDate(new Date(date), locale, "UTC"),
        time: formatTime(new Date(time), locale, TAIWAN_TIME_ZONE),
      }),
    getStateText(time: number, street: Street) {
      const sun = getDaySun(time, street);
      return t(`view.states.${getSunState(sun, street)}`, {
        altitude: formatNumber(Math.max(0, sun.altitude), locale, 1),
        offset: formatNumber(Math.abs(getOffset(sun, street)), locale, 1),
      });
    },
  };
}
