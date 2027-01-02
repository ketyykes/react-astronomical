import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime, toWholeMinute } from "@/lib/format-time";
import type { Look } from "@/lib/live-surface/view";

import { DARK_ALTITUDE, type SolView, type SunTimes } from "./sol-scene";

// 比這還高就說是接近頭頂
const OVERHEAD_ALTITUDE = 80;

/** 某一刻的時間，以及太陽與地球在哪裡 */
export function useSolText() {
  const { t } = useTranslation(["mars-landings", "common"]);
  const { locale } = useLocale();

  const getPlace = ({ azimuth, altitude }: Look) => ({
    altitude: Math.abs(Math.round(altitude)),
    direction: t(`common:directions.${getDirectionKey(azimuth)}`),
  });

  function getSunText({ sun }: SolView): string {
    const altitude = Math.round(sun.altitude);
    if (altitude === 0) return t("sunset.sunAtHorizon", getPlace(sun));
    if (altitude < 0) return t("sunset.sunDown", getPlace(sun));
    return t(altitude >= OVERHEAD_ALTITUDE ? "sunset.sunOverhead" : "sunset.sunUp", getPlace(sun));
  }

  function getEarthText({ sun, earth }: SolView): string {
    if (earth.altitude < 0) return t("sunset.earthDown");
    return t(
      sun.altitude > DARK_ALTITUDE ? "sunset.earthHidden" : "sunset.earthUp",
      getPlace(earth),
    );
  }

  return {
    getMoment: (view: SolView, hour: number, time: Date) => ({
      time: t("sunset.time", { time: formatHour(hour) }),
      places: [
        [
          t("sunset.world", {
            date: formatDate(toWholeMinute(time), locale, "UTC"),
            time: formatTime(toWholeMinute(time), locale, "UTC"),
          }),
        ],
        [getSunText(view)],
        [getEarthText(view)],
      ],
    }),
    getDay({ rise, set, isAlwaysUp }: SunTimes): string {
      if (rise === null || set === null) {
        return t(isAlwaysUp ? "sunset.alwaysUp" : "sunset.alwaysDown");
      }
      return t("sunset.day", { rise: formatHour(rise), set: formatHour(set) });
    },
  };
}

/** 當地太陽時寫成時鐘的樣子 */
export function formatHour(hour: number): string {
  const minutes = Math.min(1439, Math.round(hour * 60));
  return [Math.floor(minutes / 60), minutes % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}
