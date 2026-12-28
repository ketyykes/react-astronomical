// 三百多顆星的名稱只有星座頁用得到，由伺服器帶進頁面，不放進每一頁都會下載的語系資源
import type { Locale } from "@/i18n/config";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import type { ConstellationStar } from "@/lib/astronomy/constellations.server";

import genitives from "./en/constellation-genitives.server";
import zhConstellations from "./zh-TW/constellations";
import zhStarNames from "./zh-TW/star-names.server";

/** 恆星在該語系的專有名稱，例如「參宿七」、`Rigel`；沒有時為 null */
export function getProperName(star: ConstellationStar, locale: Locale): string | null {
  if (locale === "en") {
    return star.name;
  }
  return zhStarNames[star.id] ?? null;
}

/** 恆星在該語系的名稱；沒有專有名稱時以星座與編號表示，例如「獵戶座 π³ 星」、`π³ Orionis` */
export function getStarName(
  star: ConstellationStar,
  constellationId: IauConstellationId,
  locale: Locale,
): string {
  const properName = getProperName(star, locale);
  if (properName) {
    return properName;
  }
  if (locale === "en") {
    return `${star.designation} ${genitives[constellationId]}`;
  }
  return `${zhConstellations.names[constellationId]} ${star.designation} 星`;
}
