import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";

/** 所選城市的時刻與月影的時速；太快而沒有意義時是 null */
export function useStatusText(city: City) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();

  return (time: string, speed: number | null): string => {
    const values = { city: t(`cities:${city.id}`), time };
    if (speed === null) return t("tour.edge", values);
    return t("tour.moving", {
      ...values,
      speed: formatNumber(Math.round(speed / 100) * 100, locale),
    });
  };
}
