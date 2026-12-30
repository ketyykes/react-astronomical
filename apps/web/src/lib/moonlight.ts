import type { TFunction } from "i18next";

import type { StargazingNight } from "@/lib/astronomy/stargazing.server";

/** 建議時段的月光 */
export function getMoonText(
  t: TFunction<["stargazing"]>,
  {
    windowMoon,
    isMoonlit,
    moonIllumination,
  }: Pick<StargazingNight, "windowMoon" | "isMoonlit" | "moonIllumination">,
): string {
  const percent = Math.round(moonIllumination * 100);
  if (windowMoon === "none") {
    return t("answer.moonDown");
  }
  if (!isMoonlit) {
    return t("answer.moonDim", { percent });
  }
  return t(windowMoon === "all" ? "answer.moonlit" : "answer.moonlitPart", { percent });
}
