import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { MOON_LIMIT } from "@/lib/astronomy/milky-way";
import type { SkyFrame } from "@/lib/astronomy/sky-frame";
import { findDarkness, type SkyView } from "@/lib/astronomy/sky-view";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

/** 第一個畫面的答案：那一刻看得到哪些行星、有沒有月光，以及天色夠不夠暗 */
export function SkyAnswer({
  view,
  frame,
  time,
  city,
}: {
  view: SkyView;
  frame: SkyFrame;
  time: number;
  city: City;
}) {
  const { t } = useTranslation(["sky-chart", "sky"]);
  const { locale } = useLocale();
  const { light, planets, lowPlanets, isMoonUp, moonIllumination } = view;
  const formatPlanets = (ids: SkyView["planets"]) =>
    new Intl.ListFormat(locale).format(ids.map((id) => t(`sky:planets.${id}`)));

  function getTexts(): { headline: string; detail: string } {
    if (light === "day" || light === "bright") {
      const darkness = findDarkness(frame, time);
      return {
        headline: t(`answer.${light}`),
        detail:
          darkness === null
            ? t("answer.earlier")
            : t("answer.later", {
                time: formatTime(new Date(darkness), locale, city.timeZone),
              }),
      };
    }
    const moon = isMoonUp
      ? t("answer.moon.up", { percent: Math.round(moonIllumination * 100) })
      : t("answer.moon.down");
    const isMoonlit = isMoonUp && moonIllumination >= MOON_LIMIT;
    const details = [
      t(isMoonlit && light !== "dusk" ? `answer.moonlit.${light}` : `answer.light.${light}`),
    ];
    if (lowPlanets.length > 0) {
      details.push(
        t("answer.low", { count: lowPlanets.length, planets: formatPlanets(lowPlanets) }),
      );
    }
    return {
      headline:
        planets.length > 0
          ? t("answer.planets", { count: planets.length, planets: formatPlanets(planets), moon })
          : t("answer.noPlanets", { moon }),
      detail: details.join(locale === "en" ? " " : ""),
    };
  }

  const { headline, detail } = getTexts();
  return (
    <div data-testid="sky-answer" className="space-y-3">
      <p className="text-2xl leading-snug font-bold text-balance tabular-nums">{headline}</p>
      <p className="text-lg leading-relaxed text-pretty tabular-nums">{detail}</p>
    </div>
  );
}
