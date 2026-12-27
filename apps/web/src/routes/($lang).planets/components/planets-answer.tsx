import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { PlanetNight, VisiblePlanetNight } from "@/lib/astronomy/planets.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

import { getPositionText } from "../planet-text";

const PERIODS = ["evening", "allNight", "midnight", "morning"] as const;

/** 開頭的答案：今晚用肉眼看得到哪些行星，以及最亮的那顆怎麼找 */
export function PlanetsAnswer({ night, now, city }: { night: PlanetNight; now: Date; city: City }) {
  const { t } = useTranslation(["planets", "common", "cities"]);
  const { locale } = useLocale();
  const { timeZone } = city;

  const visible = night.planets.filter((planet): planet is VisiblePlanetNight => planet.isVisible);
  const nakedEye = visible.filter(({ equipment }) => equipment === "nakedEye");
  const faint = visible.filter(({ equipment }) => equipment === "binoculars");

  const listFormatter = new Intl.ListFormat(locale);
  const nightDate = night.sunset ?? now;

  function getName({ id, equipment, period, start, end }: VisiblePlanetNight): string {
    const values = {
      planet: t(`names.${id}`),
      start: formatTime(start, locale, timeZone),
      end: formatTime(end, locale, timeZone),
    };
    // 天王星與海王星只在天色全暗時看得到，夏季可能不到一小時，因此一律附起訖
    if (period === "midnight" || equipment === "binoculars") {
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
  const sentences: string[] = [];

  if (nakedEye.length === 0) {
    sentences.push(t("answer.none", values));
  } else {
    const groups = PERIODS.flatMap((period) => {
      const planets = nakedEye.filter((planet) => planet.period === period);
      return planets.length > 0
        ? t(`answer.groups.${period}`, { planets: listFormatter.format(planets.map(getName)) })
        : [];
    });
    sentences.push(
      t("answer.visible", {
        ...values,
        count: nakedEye.length,
        // 中文的分組以逗號分隔，用頓號會和組內的行星名稱混在一起
        groups: locale === "en" ? listFormatter.format(groups) : groups.join("，"),
      }),
    );

    const brightest = nakedEye.reduce((a, b) => (b.magnitude < a.magnitude ? b : a));
    sentences.push(
      t(nakedEye.length === 1 ? "answer.only" : "answer.brightest", {
        planet: t(`names.${brightest.id}`),
        date: formatDate(brightest.bestTime, locale, timeZone),
        time: formatTime(brightest.bestTime, locale, timeZone),
        position: getPositionText(t, brightest),
      }),
    );
  }

  if (faint.length > 0) {
    sentences.push(t("answer.faint", { planets: listFormatter.format(faint.map(getName)) }));
  }

  // 英文句子之間需要空格，中文不用
  return (
    <p className="max-w-prose text-lg leading-relaxed text-pretty">
      {sentences.join(locale === "en" ? " " : "")}
    </p>
  );
}
