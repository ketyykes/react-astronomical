import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { PlanetNight, VisiblePlanetNight } from "@/lib/astronomy/planets.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

const GROUPS = ["evening", "allNight", "midnight", "lateNight", "morning"] as const;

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

  /** 清晨看得到、但半夜前就升得夠高的另成一組，才不會讓人以為要等到清晨 */
  function getGroup({ period, start }: VisiblePlanetNight): (typeof GROUPS)[number] {
    const isUpBeforeMidnight = getLocalDate(start, timeZone) === getLocalDate(nightDate, timeZone);
    return period === "morning" && isUpBeforeMidnight ? "lateNight" : period;
  }

  function getName(planet: VisiblePlanetNight): string {
    const { id, start, end } = planet;
    const values = {
      planet: t(`names.${id}`),
      start: formatTime(start, locale, timeZone),
      end: formatTime(end, locale, timeZone),
    };
    const group = getGroup(planet);
    if (group === "midnight") {
      return t("answer.during", values);
    }
    return group === "lateNight" ? t("answer.since", values) : values.planet;
  }

  const values = {
    city: t(`cities:${city.id}`),
    date: formatDate(nightDate, locale, timeZone),
  };
  const groups = GROUPS.flatMap((group) => {
    const planets = nakedEye
      .filter((planet) => getGroup(planet) === group)
      // 標出從幾點開始的，由早到晚
      .sort((a, b) => (group === "lateNight" ? a.start.getTime() - b.start.getTime() : 0));
    return planets.length > 0
      ? t(`answer.groups.${group}`, { planets: listFormatter.format(planets.map(getName)) })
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
