import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";
import type { Look } from "@/lib/live-surface/view";

import type { StandView } from "./stand-scene";

// 比這還高就說是接近頭頂
const OVERHEAD_ALTITUDE = 80;

/** 某一刻的時間，以及地球與太陽在哪裡；背面不提地球 */
export function useStandText() {
  const { t } = useTranslation(["moon-landings", "common"]);
  const { locale } = useLocale();

  const getPlace = ({ azimuth, altitude }: Look) => ({
    altitude: Math.round(altitude),
    direction: t(`common:directions.${getDirectionKey(azimuth)}`),
  });

  function getEarthText({ earth, lit }: StandView): string {
    if (earth.altitude < 0) return t("stand.earthBelow");
    const values = { ...getPlace(earth), percent: Math.round(lit * 100) };
    if (earth.altitude >= OVERHEAD_ALTITUDE) return t("stand.earthOverhead", values);
    return t("stand.earthAt", values);
  }

  function getSunText({ sun }: StandView): string {
    if (sun.altitude < 0) return t("stand.sunDown");
    if (sun.altitude >= OVERHEAD_ALTITUDE) return t("stand.sunOverhead", getPlace(sun));
    return t("stand.sunUp", getPlace(sun));
  }

  return (view: StandView, time: Date, isFar: boolean) => ({
    time: t("stand.time", {
      date: formatDate(time, locale, "UTC"),
      time: formatTime(time, locale, "UTC"),
    }),
    places: isFar ? [[getSunText(view)]] : [[getEarthText(view)], [getSunText(view)]],
  });
}
