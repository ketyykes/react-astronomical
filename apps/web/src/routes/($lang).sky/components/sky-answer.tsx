import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { MOON_LIMIT } from "@/lib/astronomy/milky-way";
import type { SkyFrame } from "@/lib/astronomy/sky-frame";
import { findDarkness, type SkyView } from "@/lib/astronomy/sky-view";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

import { useBrightText } from "../use-bright-text";

/** 第一個畫面的答案：那一刻看得到哪些行星、有沒有月光，以及天色夠不夠暗 */
export function SkyAnswer({
  view,
  frame,
  time,
  city,
  isSettled,
}: {
  view: SkyView;
  frame: SkyFrame;
  time: number;
  city: City;
  // 拖曳與播放途中不通知螢幕報讀器
  isSettled: boolean;
}) {
  const { t } = useTranslation(["sky-chart", "sky"]);
  const { locale } = useLocale();
  const getBrightText = useBrightText();
  const { light, brightest, planets, lowPlanets, brightLowPlanets, isMoonUp, moonIllumination } =
    view;
  const formatPlanets = (ids: SkyView["planets"]) =>
    new Intl.ListFormat(locale).format(ids.map((id) => t(`sky:planets.${id}`)));

  function getLightText(darkness: "dusk" | "dark" | "night"): string {
    if (darkness === "dusk") {
      return t(planets.length > 0 ? "answer.light.dusk" : "answer.light.duskStars");
    }
    const isMoonlit = isMoonUp && moonIllumination >= MOON_LIMIT;
    return t(isMoonlit ? `answer.moonlit.${darkness}` : `answer.light.${darkness}`);
  }

  function getHeadline(moon: string): string {
    if (planets.length > 0) {
      return t("answer.planets", { count: planets.length, planets: formatPlanets(planets), moon });
    }
    return t(lowPlanets.length > 0 ? "answer.onlyLow" : "answer.noPlanets", { moon });
  }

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
    const details = [getLightText(light)];
    if (brightest.length > 0) {
      details.push(t("answer.brightest", getBrightText(brightest[0])));
    }
    if (brightLowPlanets.length > 0) {
      details.push(
        t("answer.lowBright", {
          count: brightLowPlanets.length,
          planets: formatPlanets(brightLowPlanets),
        }),
      );
    }
    const dimPlanets = lowPlanets.filter((id) => !brightLowPlanets.includes(id));
    if (dimPlanets.length > 0) {
      details.push(
        t("answer.low", { count: dimPlanets.length, planets: formatPlanets(dimPlanets) }),
      );
    }
    return {
      headline: getHeadline(moon),
      detail: details.join(locale === "en" ? " " : ""),
    };
  }

  const { headline, detail } = getTexts();
  return (
    <div
      data-testid="sky-answer"
      aria-live={isSettled ? "polite" : "off"}
      // 窄畫面的滑桿在下方，保留高度，拖曳時才不會上下跳
      className="space-y-3 max-lg:min-h-36"
    >
      <p className="text-2xl leading-snug font-bold text-balance tabular-nums">{headline}</p>
      <p className="text-lg leading-relaxed text-pretty tabular-nums">{detail}</p>
    </div>
  );
}
