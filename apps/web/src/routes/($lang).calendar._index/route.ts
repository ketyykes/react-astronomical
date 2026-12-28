import { redirect } from "react-router";

import { DEFAULT_LOCALE, localizePath, parseLocalePrefix } from "@/i18n/config";
import { getCalendarYear } from "@/lib/astronomy/year-events";
import { resolveCity } from "@/lib/cities";

import type { Route } from "./+types/route";

/** 沒有年份的網址轉到現在該看的那一年，保留語系與城市等查詢參數 */
export function loader({ url, params }: Route.LoaderArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const city = resolveCity(url.searchParams.get("city"));
  const path = `/calendar/${getCalendarYear(new Date(), city)}`;

  return redirect(`${localizePath(path, locale)}${url.search}`);
}
