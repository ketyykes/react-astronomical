import type { TFunction } from "i18next";

import type { UpcomingItem } from "@/lib/astronomy/upcoming-items.server";

/** 天象的名稱；英文的日月食以小寫開頭，單獨顯示時由樣式改成大寫 */
export function getEventName(
  t: TFunction<["events", "event-names", "sky"]>,
  event: UpcomingItem,
): string {
  if (event.type === "meteorShower") {
    return t("upcoming.meteorShower", { name: t(`event-names:meteorShowers.${event.id}`) });
  }
  if (event.type === "conjunction") {
    const [first, second] = event.planets;
    return t("conjunction", {
      first: t(`sky:planets.${first}`),
      second: t(`sky:planets.${second}`),
    });
  }
  if (event.type === "opposition") {
    return t("opposition", { planet: t(`sky:planets.${event.planet}`) });
  }
  if (event.type === "marsOpposition") {
    return t("marsOpposition");
  }
  if (event.type === "moonApproach") {
    return t("moonApproach", { planet: t(`sky:planets.${event.planet}`) });
  }
  if (event.type === "fullMoon") {
    return t("fullMoon");
  }
  return event.type === "solar"
    ? t(`event-names:solar.${event.kind}`)
    : t(`event-names:lunar.${event.kind}`);
}
