import { useTranslation } from "react-i18next";

import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";

import type { ViewMode } from "./stream-scene";
import { getStatus, type StreamPeak } from "./stream-times";

/** 說明地球正穿過哪一條塵埃帶，或下一場還有幾天 */
export function useStreamText(peaks: StreamPeak[]) {
  const { t } = useTranslation("meteors");

  const getInsideText = ({ id, stream }: StreamPeak, mode: ViewMode) =>
    t(`streams.inside.${mode}`, {
      name: t(`names.${id}`),
      parent: t(`streams.parents.${stream}`),
      speed: METEOR_SHOWERS.find((shower) => shower.id === id)!.speed,
    });
  const getNextText = ({ id }: StreamPeak, count: number) =>
    t("streams.next", { name: t(`names.${id}`), count });

  return {
    getStatusText(time: number, mode: ViewMode): string {
      const { peak, isInside, days } = getStatus(peaks, time);
      if (isInside) return getInsideText(peak, mode);
      if (days === null) return t("streams.over");
      return getNextText(peak, days);
    },
    /** 可能出現的每一種說明，用來預留高度 */
    getAllTexts: (): string[] => [
      ...peaks.flatMap((peak) => [
        getInsideText(peak, "far"),
        getInsideText(peak, "earth"),
        getNextText(peak, 100),
      ]),
      t("streams.over"),
    ],
  };
}
