import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { PlanetTonight } from "@/lib/astronomy/tonight-outlook.server";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

/** 天色夠暗時，一顆行星目前的狀態，例如「現在在天上」「05:19 起」；其他時候不顯示 */
export function PlanetStateText({
  planet: { start, current },
  city,
}: {
  planet: PlanetTonight;
  city: City;
}) {
  const { t } = useTranslation("tonight");
  const { locale } = useLocale();

  return (
    current && t(`states.${current.state}`, { time: formatTime(start, locale, city.timeZone) })
  );
}
