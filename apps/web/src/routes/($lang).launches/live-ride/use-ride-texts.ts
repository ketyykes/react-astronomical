import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";

import { getPhase, type Ride } from "./ride-flight";

/** 時刻、高度、速度與距離排版成文字；頁面的階段清單與控制項共用 */
export function useRideTexts() {
  const { t } = useTranslation("launches");
  const { locale } = useLocale();

  /** 10 公里以下寫到小數一位，剛起飛時才看得出在上升 */
  function getKilometers(value: number) {
    return t("ride.kilometers", { value: formatNumber(value, locale, value < 9.95 ? 1 : 0) });
  }

  return {
    getTimeText(time: number) {
      const seconds = Math.round(Math.abs(time));
      if (time < 0) return t("ride.time.before", { seconds });
      if (seconds < 60) return t("ride.time.seconds", { seconds });
      return t("ride.time.minutes", { minutes: Math.floor(seconds / 60), seconds: seconds % 60 });
    },
    getAltitudeText: ({ altitude }: Ride) => getKilometers(altitude),
    getDistanceText: ({ downrange }: Ride) => getKilometers(downrange),
    getSpeedText: ({ speed }: Ride) =>
      t("ride.perSecond", { value: formatNumber(speed / 1000, locale, 2) }),
    getPhaseText: (time: number) => t(`ride.phases.${getPhase(time)}`),
  };
}
