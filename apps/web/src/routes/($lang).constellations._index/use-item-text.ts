import { useTranslation } from "react-i18next";

import { getPeakHeight, OVERHEAD_ALTITUDE } from "@/lib/constellation-format";
import { getDirectionKey } from "@/lib/direction";

import type { HiddenItem, LaterItem, TonightItem } from "./constellation-list.server";

/** 星座最高時的方向與仰角，以及看不到的原因 */
export function useItemText() {
  const { t } = useTranslation(["constellations", "common"]);

  return {
    getPositionText({ azimuth, altitude }: TonightItem | LaterItem): string {
      return t(altitude >= OVERHEAD_ALTITUDE ? "list.tonight.overhead" : "list.tonight.position", {
        direction: t(`common:directions.${getDirectionKey(azimuth)}`),
        altitude: Math.round(altitude),
      });
    },
    getHiddenText({ star, altitude }: HiddenItem): string {
      if (star) {
        return t(star.count === 1 ? "list.hidden.star" : "list.hidden.stars", {
          star: star.name,
          count: star.count,
        });
      }
      const height = getPeakHeight(altitude);
      if (!height) {
        return t("list.hidden.belowHorizon");
      }
      return t("list.hidden.low", {
        height: t(`heights.${height.key}`, { degrees: height.degrees }),
      });
    },
  };
}
