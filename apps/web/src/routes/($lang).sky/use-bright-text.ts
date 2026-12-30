import { useTranslation } from "react-i18next";

import { type BrightItem, getSide } from "@/lib/astronomy/sky-view";
import { getDirectionKey } from "@/lib/direction";

/** 一顆星的名稱、方位與仰角，結論與清單用同樣的寫法 */
export function useBrightText() {
  const { t } = useTranslation(["sky-chart", "sky", "common"]);

  return (item: BrightItem) => {
    const direction = t(`common:directions.${getDirectionKey(item.azimuth)}`);
    return {
      name: item.kind === "planet" ? t(`sky:planets.${item.id}`) : t(`sky:stars.${item.id}`),
      place:
        getSide(item) === "overhead" ? t("brightest.overhead") : t("brightest.side", { direction }),
      altitude: Math.round(item.altitude),
    };
  };
}
