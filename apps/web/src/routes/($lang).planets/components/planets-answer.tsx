import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { PlanetNight, VisiblePlanetNight } from "@/lib/astronomy/planets.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

const PERIODS = ["evening", "allNight", "midnight", "morning"] as const;

/** 那天晚上有哪些肉眼可見的行星，依傍晚到清晨分組；沒有其他結論時就是第一句話 */
export function PlanetsAnswer({
  night,
  now,
  isHeadline,
  city,
}: {
  night: PlanetNight;
  now: Date;
  isHeadline: boolean;
  city: City;
}) {
  const { t } = useTranslation(["planets", "cities"]);
  const { locale } = useLocale();
  const { timeZone } = city;

  // 需要雙筒望遠鏡的只列在下方清單
  const nakedEye = night.planets
    .filter((planet): planet is VisiblePlanetNight => planet.isVisible)
    .filter(({ equipment }) => equipment === "nakedEye");

  const listFormatter = new Intl.ListFormat(locale);
  const nightDate = night.sunset ?? now;

  function getName({ id, period, start, end }: VisiblePlanetNight): string {
    const values = {
      planet: t(`names.${id}`),
      start: formatTime(start, locale, timeZone),
      end: formatTime(end, locale, timeZone),
    };
    if (period === "midnight") {
      return t("answer.during", values);
    }
    const isUpBeforeMidnight = getLocalDate(start, timeZone) === getLocalDate(nightDate, timeZone);
    if (period === "morning" && isUpBeforeMidnight) {
      return t("answer.since", values);
    }
    return values.planet;
  }

  const values = {
    city: t(`cities:${city.id}`),
    date: formatDate(nightDate, locale, timeZone),
  };
  const groups = PERIODS.flatMap((period) => {
    const planets = nakedEye.filter((planet) => planet.period === period);
    return planets.length > 0
      ? t(`answer.groups.${period}`, { planets: listFormatter.format(planets.map(getName)) })
      : [];
  });

  return (
    <p
      className={
        isHeadline
          ? "max-w-prose text-2xl leading-snug font-bold text-pretty"
          : "max-w-prose text-lg leading-relaxed text-pretty"
      }
    >
      {groups.length === 0
        ? t("answer.none", values)
        : t("answer.visible", {
            ...values,
            count: nakedEye.length,
            // 中文的分組以逗號分隔，用頓號會和組內的行星名稱混在一起
            groups: locale === "en" ? listFormatter.format(groups) : groups.join("，"),
          })}
    </p>
  );
}
