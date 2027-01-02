import { useTranslation } from "react-i18next";

import type { BirthdayStarId } from "@/lib/astronomy/birthday-stars";

import type { HighlightId } from "./birth-night.server";

/** 月亮、行星或生日星的名稱 */
export function useHighlightName(starId: BirthdayStarId) {
  const { t } = useTranslation(["birthday", "sky"]);
  return (id: HighlightId) => {
    if (id === "moon") return t("sky:moon");
    if (id === "star") return t("night.yourStar", { star: t(`stars.${starId}`) });
    return t(`sky:planets.${id}`);
  };
}
